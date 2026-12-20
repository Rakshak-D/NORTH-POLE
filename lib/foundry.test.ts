import { afterEach, expect, test, vi } from "vitest";
import { postDocument } from "../app/post";
import {
  adventure,
  dedication,
  puzzle,
  type Adventure,
  type Inspiration,
} from "./adventure";
import { formatFor, suitable, compose } from "./foundry";
import { POST } from "../app/api/workshop/route";
import { inferenceLedger } from "./model";
import { admit } from "./admission";
const c: Inspiration = {
  input: { text: "Lou loves clouds. No paint.", budget: "4", currency: "USD" },
  gift: "Cloud puzzle",
  objection: "Is it too easy?",
  response: "Make up a story.",
};
const story: Adventure = {
  mode: "relay",
  word: "breeze",
  title: "Blue & White",
  left: {
    place: "Cloud bay",
    mystery: "What did the cloud say?",
    twist: "What if it turns to snow?",
  },
  right: {
    place: "Puzzle tower",
    mystery: "Where is the puzzle hidden?",
    twist: "What if the tower flies?",
  },
  invitation: "Shall we imagine a cloud with wings?",
};
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});
test.each(["breeze", "noon", "feathers", "BIRD"])(
  "number key decodes %s exactly",
  (word) => {
    const { letters, code } = puzzle(word);
    expect(new Set(letters).size).toBe(12);
    expect(code.map((i) => letters[i - 1]).join("")).toBe(word.toUpperCase());
  },
);
test("activities use interests with an oral alternative", () => {
  expect(formatFor("Lou sketches clouds. No screens.")).toBe("mosaic");
  for (const text of [
    "Lou hates drawing.",
    "Lou draws. Limited mobility.",
    "Lou enjoys clouds.",
  ])
    expect(formatFor(text)).toBe("relay");
});
test("both paths need a connection, valid secret and safe invitation", () => {
  const schema = suitable(c);
  expect(schema.parse(story)).toEqual(story);
  for (const patch of [
    { mode: "mosaic" },
    { title: "The breeze" },
    { title: "<script>" },
    { word: "xx" },
    { word: "1111" },
    { word: "!!!!!!" },
    { right: story.left },
    { left: { ...story.left, mystery: "Go!" } },
    { invitation: "Shall we imagine paint?" },
    { invitation: "Remember our trip?" },
    { title: "www.fake.test" },
    {
      left: {
        place: "Volcano",
        mystery: "What is inside?",
        twist: "Who is there?",
      },
    },
  ])
    expect(schema.safeParse({ ...story, ...patch }).success).toBe(false);
});
test("recipient copy contains plain text only", () => {
  const html = postDocument(story, crypto.randomUUID(), "Let's write & play");
  expect(html).toContain("Let&#39;s write &amp; play");
  expect(html).toContain("default-src 'none'");
  expect(html).not.toContain(c.input.text);
  expect(html).not.toContain(c.objection);
  expect(() => postDocument(story, "bad")).toThrow();
  expect(dedication.safeParse("</script>").success).toBe(false);
  expect(adventure.safeParse({ ...story, letter: c.input.text }).success).toBe(
    false,
  );
});
const request = (data: unknown, origin = "http://localhost") =>
  new Request("http://localhost/api/workshop", {
    headers: {
      origin,
      "Content-Type": "application/json",
      "x-real-ip": "192.0.2.1",
    },
    method: "POST",
    body: JSON.stringify(data),
  });
test("same admission restrictions and firewall protect the optional POST", async () => {
  vi.stubEnv("VERCEL", "");
  const valid = { ...c.input, makeGift: true };
  expect(await admit(request(valid))).toEqual(valid);
  expect(await admit(request(valid, "https://elsewhere.test"))).toMatchObject({
    status: 403,
  });
  for (const input of [
    { ...c.input, makeGift: "true" },
    { ...c, ticket: crypto.randomUUID() },
    { ...c.input, budget: "0" },
    { ...c.input, text: "a@example.com" },
    { ...c.input, extra: true },
  ])
    expect(await admit(request(input))).toMatchObject({
      status: 400,
    });
  vi.stubEnv("NODE_ENV", "production");
  vi.stubEnv("VERCEL", "1");
  vi.stubEnv("AI_PROVIDER", "groq");
  vi.stubEnv("GROQ_API_KEY", "test-only");
  const gate = vi.fn(async () => new Response(null, { status: 429 }));
  vi.stubGlobal("fetch", gate);
  expect(await admit(request(valid))).toMatchObject({ status: 429 });
  expect(gate).toHaveBeenCalledWith(
    expect.stringContaining("north-pole-letters"),
    expect.anything(),
  );
});

function council() {
  vi.stubEnv("VERCEL", "");
  vi.stubEnv("AI_PROVIDER", "ollama");
  const mock = vi.fn();
  vi.stubGlobal("fetch", mock);
  const reply = (data: unknown) =>
    mock.mockResolvedValueOnce(
      Response.json({ message: { content: JSON.stringify(data) } }),
    );
  for (const gift of [c.gift, "Kite", "Scarf"])
    reply({
      gift,
      evidence: "L1",
      ideas: ["a", "b", "c"],
      pitch: "For watching clouds.",
      price: "3",
    });
  const turn = (by: string) => ({
    by,
    evidence: "L1",
    challenge: c.objection,
    answer: c.response,
    outcome: "hold",
  });
  reply({ G1: turn("Merry"), G2: turn("Pip"), G3: turn("Bramble") });
  reply({
    pick: "G1",
    weighed: "G1",
    reason: "For cloud watching.",
    tradeoff: "Less warm.",
    moment: "Wrap it in blue.",
  });
  return { mock, reply };
}
test.each([{}, { makeGift: false }])(
  "plain council ends at Santa %j",
  async (pref) => {
    const { mock } = council();
    const r = await POST(request({ ...c.input, ...pref }));
    const lines = (await r.text()).trim().split("\n");
    expect(lines).toHaveLength(5);
    expect(JSON.parse(lines[4]).verdict.pick).toBe("Bramble");
    expect(mock).toHaveBeenCalledTimes(5);
  },
);
test("verdict is readable before optional generation resolves", async () => {
  const { mock } = council();
  let finish!: (r: Response) => void;
  mock.mockImplementationOnce(
    () =>
      new Promise<Response>((resolve) => {
        finish = resolve;
      }),
  );
  const r = await POST(request({ ...c.input, makeGift: true }));
  const reader = r.body!.pipeThrough(new TextDecoderStream()).getReader();
  for (let i = 0; i < 4; i++) await reader.read();
  expect(JSON.parse((await reader.read()).value!).verdict.pick).toBe("Bramble");
  await vi.waitFor(() => expect(mock).toHaveBeenCalledTimes(6));
  expect(mock.mock.calls[5][1].body).toContain(c.objection);
  finish(Response.json({ message: { content: JSON.stringify(story) } }));
  expect(JSON.parse((await reader.read()).value!)).toEqual({ story });
  expect((await reader.read()).done).toBe(true);
});
test("bad optional data leaves a complete council and sends a separate failure", async () => {
  const { mock } = council();
  mock.mockImplementation(async () => Response.json({}));
  const lines = (
    await (await POST(request({ ...c.input, makeGift: true }))).text()
  )
    .trim()
    .split("\n");
  expect(JSON.parse(lines[4]).verdict).toBeDefined();
  expect(JSON.parse(lines[5])).toEqual({ story: null });
  expect(mock).toHaveBeenCalledTimes(9);
});
test("failure spends only the remaining letter allowance", async () => {
  vi.stubEnv("AI_PROVIDER", "ollama");
  const mock = vi.fn(async () => Response.json({}));
  vi.stubGlobal("fetch", mock);
  const ledger = inferenceLedger();
  ledger.remaining = 1;
  await expect(
    compose(c, ledger, new AbortController().signal),
  ).rejects.toThrow();
  await expect(
    compose(c, ledger, new AbortController().signal),
  ).rejects.toThrow();
  expect(mock).toHaveBeenCalledTimes(1);
});
test("reader cancellation aborts pending generation", async () => {
  const { mock } = council();
  let signal: AbortSignal | undefined;
  mock.mockImplementationOnce(
    (_, o) =>
      new Promise((_, reject) => {
        signal = o.signal;
        o.signal.addEventListener("abort", () => reject(Error()));
      }),
  );
  const r = await POST(request({ ...c.input, makeGift: true }));
  const reader = r.body!.getReader();
  for (let i = 0; i < 5; i++) await reader.read();
  await vi.waitFor(() => expect(signal).toBeDefined());
  await reader.cancel();
  expect(signal!.aborted).toBe(true);
});
test("old redemption payload cannot invoke a model", async () => {
  const { mock } = council();
  const req = new Request("http://localhost/api/workshop?gift", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ ...c, ticket: crypto.randomUUID() }),
  });
  expect((await POST(req)).status).toBe(400);
  expect(mock).not.toHaveBeenCalled();
});
