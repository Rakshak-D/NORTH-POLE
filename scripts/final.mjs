// Standalone, fictional fixtures only. Capture response content and quota counts, never headers or prompts.
import { writeFileSync, existsSync } from "node:fs";
import { setTimeout as wait } from "node:timers/promises";
import { run } from "../lib/workshop.ts";
import { examples } from "../lib/letter.ts";
import { AsyncLocalStorage } from "node:async_hooks";
if (existsSync(".env.local")) process.loadEnvFile(".env.local");
if (
  process.env.AI_PROVIDER !== "groq" ||
  !process.env.GROQ_API_KEY ||
  process.env.GROQ_MODEL !== "openai/gpt-oss-20b"
)
  throw Error("Expected private Groq settings");
const cases = [
  examples[1],
  {
    text: "Ivy loves puzzles and dinosaurs. No sweets.",
    currency: "USD",
    budget: "4",
  },
  {
    text: "Ari makes beats on the train. They already own headphones. Quiet gifts only.",
    currency: "CAD",
    budget: "42",
  },
  {
    text: "Sol draws maps of imaginary cities. Their desk folds away every evening. No more books.",
    currency: "AUD",
    budget: "15",
  },
  examples[2],
  {
    ...examples[1],
    text:
      examples[1].text +
      " No books or maps. I want something we can do together.",
  },
  examples[0],
];
const context = new AsyncLocalStorage();
const provider = globalThis.fetch;
globalThis.fetch = async (url, options) => {
  const trial = context.getStore();
  const r = await provider(url, options);
  const data = r.ok ? await r.clone().json() : null;
  const entry = {
    ms: Date.now() - trial.start,
    status: r.status,
    used: data?.usage?.total_tokens,
  };
  for (const key of [
    "limit-tokens",
    "remaining-tokens",
    "limit-requests",
    "remaining-requests",
  ]) {
    const v = r.headers.get("x-ratelimit-" + key);
    if (v && /^\d+$/.test(v)) entry[key] = Number(v);
  }
  if (r.status === 400) {
    const details = (
      await r
        .clone()
        .json()
        .catch(() => null)
    )?.error;
    if (details?.code === "json_validate_failed")
      entry.validationFailure = true;
  }
  if (data) {
    try {
      entry.content = JSON.parse(data.choices[0].message.content);
    } catch {
      entry.invalid = true;
    }
  }
  trial.calls.push(entry);
  return r;
};
async function trial(index) {
  const input = cases[index],
    start = Date.now(),
    calls = [],
    events = [];
  const control = new AbortController();
  let error;
  try {
    await context.run({ start, calls }, () =>
      run(
        input,
        (e) => events.push(e),
        AbortSignal.any([control.signal, AbortSignal.timeout(110000)]),
      ),
    );
  } catch (e) {
    error =
      e.name === "Error" &&
      e.message.length < 120 &&
      !/gsk_|Bearer/.test(e.message)
        ? e.message
        : "Incomplete response";
  } finally {
    control.abort();
  }
  const record = {
    index,
    model: process.env.GROQ_MODEL,
    input,
    ms: Date.now() - start,
    calls,
    events,
    error,
  };
  console.log(
    index,
    record.ms,
    calls.length,
    events.at(-1)?.verdict?.pick || error,
    calls.map((c) => c.status),
    calls.at(-1)?.["remaining-tokens"],
  );
  return record;
}
const parallel = process.argv.includes("--parallel");
const pilot = process.argv.includes("--pilot");
const file = pilot
  ? ".cache/m3-pilot.json"
  : "docs/m3/" + (parallel ? "concurrent" : "groq") + ".json";
const results = [];
if (parallel) results.push(...(await Promise.all([trial(2), trial(4)])));
else
  for (const index of cases.keys()) {
    if (index) await wait(45000);
    results.push(await trial(index));
    writeFileSync(file, JSON.stringify(results, null, 2) + "\n");
    if (pilot) break;
  }
writeFileSync(file, JSON.stringify(results, null, 2) + "\n");
