import { writeFileSync } from "node:fs";
import { examples, type Letter } from "../lib/letter";
import { run, baseline } from "../lib/workshop";
// Instrument the standalone evaluator only. Never store headers, request bodies,
// private reasoning, or API error text. All cases below are fictional.
process.env.AI_PROVIDER = "ollama";
process.env.OLLAMA_MODEL = "gemma4:e2b";
const provider = globalThis.fetch;
let calls: unknown[] = [];
globalThis.fetch = async (input, init) => {
  const trial = calls;
  const res = await provider(input, init);
  if (!res.ok) {
    trial.push({ status: res.status });
    return res;
  }
  const data = await res.clone().json();
  try {
    trial.push(JSON.parse(data.message.content));
  } catch {
    trial.push({ invalid: true });
  }
  return res;
};
const cases: Letter[] = [
  ...examples,
  {
    text: "Max plays chess outdoors. He already owns a chess set. He likes photography.",
    currency: "USD",
    budget: "350",
  },
  {
    text: "Ivy loves puzzles and dinosaurs. No sweets.",
    budget: "4",
    currency: "USD",
  },
  {
    text: "Kit collects smooth stones on beach walks. The whole gift must fit in a coat pocket. Avoid plastic.",
    budget: "18",
    currency: "EUR",
  },
  {
    text: "Ari makes beats on the train. They own headphones. They prefer quiet gifts.",
    budget: "42",
    currency: "CAD",
  },
  {
    text: "Sol draws maps for imaginary cities. No more books. Their desk folds away every evening.",
    budget: "15",
    currency: "AUD",
  },
];
async function measure() {
  const results = [];
  for (const input of cases) {
    for (const mode of ["workshop", "baseline"]) {
      calls = [];
      const partial: unknown[] = [];
      const start = Date.now();
      const signal = AbortSignal.timeout(110000);
      try {
        const data =
          mode === "workshop"
            ? await run(input, (e) => partial.push(e), signal)
            : { tags: await baseline(input, signal) };
        results.push({ input, mode, calls, ms: Date.now() - start, ...data });
      } catch (e) {
        results.push({
          input,
          mode,
          ms: Date.now() - start,
          partial,
          calls,
          error: e instanceof Error ? e.message : "failed",
        });
      }
      console.log(mode, results.at(-1)?.ms, results.at(-1)?.error || "ok");
      writeFileSync(
        "docs/m2/evaluation.json",
        JSON.stringify(results, null, 2) + "\n",
      );
    }
  }
}
measure();
