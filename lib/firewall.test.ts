import { afterEach, test, expect, vi } from "vitest";
import { admit } from "./admission";
import { examples } from "./letter";
// Exercise the installed SDK. Only the upstream HTTP exchange is simulated.
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});
test("production firewall SDK handles upstream limits, recovery and missing configuration", async () => {
  vi.stubEnv("NODE_ENV", "production");
  vi.stubEnv("VERCEL", "1");
  vi.stubEnv("AI_PROVIDER", "groq");
  vi.stubEnv("GROQ_API_KEY", "test-only");
  const request = () =>
    new Request("https://workshop.example/api/workshop", {
      method: "POST",
      headers: {
        host: "workshop.example",
        "x-real-ip": "192.0.2.1",
        "content-type": "application/json",
      },
      body: JSON.stringify(examples[0]),
    });
  const responses = [204, 429, 204, 404, 500];
  const upstream = vi.fn(async (url: string, options: RequestInit) => {
    expect(url).toBe(
      "https://workshop.example/.well-known/vercel/rate-limit-api/north-pole-letters",
    );
    expect(options.signal).toBeDefined();
    return new Response(null, { status: responses.shift() });
  });
  vi.stubGlobal("fetch", upstream);
  expect(await admit(request())).toEqual(examples[0]);
  const denied = await admit(request());
  expect(denied).toMatchObject({ status: 429 });
  expect((denied as Response).headers.get("retry-after")).toBe("60");
  expect(await admit(request())).toEqual(examples[0]);
  for (const status of [503, 503])
    expect(await admit(request())).toMatchObject({ status });
  expect(upstream).toHaveBeenCalledTimes(5);
});
test("no public fallback when hosting variables are missing", async () => {
  vi.stubEnv("VERCEL", "");
  expect(
    await admit(new Request("https://workshop.example/api/workshop")),
  ).toMatchObject({ status: 503 });
});
