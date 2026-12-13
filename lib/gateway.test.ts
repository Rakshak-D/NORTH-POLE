import { expect, test, vi, afterEach, beforeEach } from "vitest";
import { ask, inferenceLedger, retryDelay } from "./model";
import { z } from "zod";
beforeEach(() => {
  vi.stubEnv("AI_PROVIDER", "gateway");
  vi.stubEnv("VERCEL_OIDC_TOKEN", "mock-identity");
  vi.stubEnv("GROQ_API_KEY", "mock-backup");
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});
const ok = () =>
  Response.json({ choices: [{ message: { content: '"valid"' } }] });
const call = (
  ledger = inferenceLedger(),
  signal = new AbortController().signal,
) => ask([], z.string(), signal, { ledger });
test("missing, invalid, explicit and HTTP-date retry hints", () => {
  expect(retryDelay(null)).toBe(5000);
  expect(retryDelay("")).toBe(5000);
  expect(retryDelay("bad")).toBe(5000);
  expect(retryDelay("0")).toBe(500);
  expect(retryDelay("Thu, 01 Jan 1970 00:00:07 GMT", 0)).toBe(7000);
});
test("no hosted identity, no calls", async () => {
  vi.stubEnv("VERCEL_OIDC_TOKEN", "");
  const fetch = vi.fn();
  vi.stubGlobal("fetch", fetch);
  await expect(call()).rejects.toThrow("settings");
  expect(fetch).not.toHaveBeenCalled();
});
test.each([402, 429, 503])(
  "parallel %i responses use serialized independent recovery",
  async (status) => {
    let active = 0,
      peak = 0;
    const mock = vi.fn(async (url: string, init: RequestInit) => {
      const body = JSON.parse(String(init.body));
      expect(body.response_format.json_schema.strict).toBe(true);
      if (url.startsWith("https://ai-gateway.vercel.sh/")) {
        expect(init.headers).toMatchObject({
          Authorization: "Bearer mock-identity",
        });
        expect(init.body).not.toContain("mock-backup");
        return new Response(null, { status });
      }
      expect(url).toBe("https://api.groq.com/openai/v1/chat/completions");
      expect(init.headers).toMatchObject({
        Authorization: "Bearer mock-backup",
      });
      peak = Math.max(++active, peak);
      await new Promise((r) => setTimeout(r, 5));
      active--;
      return ok();
    });
    vi.stubGlobal("fetch", mock);
    const ledger = inferenceLedger();
    await Promise.all([call(ledger), call(ledger), call(ledger)]);
    expect(peak).toBe(1);
    expect(mock).toHaveBeenCalledTimes(6);
    expect(ledger.remaining).toBe(4);
  },
);
test("shared cap includes rejected attempts", async () => {
  const mock = vi.fn(
    async () =>
      new Response(null, { status: 429, headers: { "retry-after": "0" } }),
  );
  vi.stubGlobal("fetch", mock);
  const ledger = inferenceLedger();
  await expect(call(ledger)).rejects.toThrow("full");
  expect(mock).toHaveBeenCalledTimes(4);
  ledger.remaining = 0;
  await expect(call(ledger)).rejects.toThrow();
  expect(mock).toHaveBeenCalledTimes(4);
});
test("queued work can be cancelled before a retry", async () => {
  const ledger = inferenceLedger();
  ledger.fallback = true;
  ledger.queue = new Promise(() => {});
  const c = new AbortController();
  const p = call(ledger, c.signal);
  c.abort();
  await expect(p).rejects.toMatchObject({ name: "AbortError" });
});
test("no paid retry on exhausted Gateway without fallback", async () => {
  vi.stubEnv("GROQ_API_KEY", "");
  const mock = vi.fn(async () => new Response(null, { status: 402 }));
  vi.stubGlobal("fetch", mock);
  await expect(call()).rejects.toThrow("Try again later");
  expect(mock).toHaveBeenCalledTimes(1);
});
