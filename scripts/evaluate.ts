import { writeFileSync } from "node:fs";
import { examples, type Letter } from "../lib/letter";
import { run, baseline } from "../lib/workshop";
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
];
async function measure() {
  const results = [];
  for (const input of cases) {
    for (const mode of ["workshop", "baseline"]) {
      const partial: unknown[] = [];
      const start = Date.now();
      const signal = AbortSignal.timeout(110000);
      try {
        const data =
          mode === "workshop"
            ? await run(input, (e) => partial.push(e), signal)
            : { tags: await baseline(input, signal) };
        results.push({ input, mode, ms: Date.now() - start, ...data });
      } catch (e) {
        results.push({
          input,
          mode,
          ms: Date.now() - start,
          partial,
          error: e instanceof Error ? e.message : "failed",
        });
      }
      console.log(mode, results.at(-1)?.ms, results.at(-1)?.error || "ok");
      writeFileSync(
        "docs/evaluation.json",
        JSON.stringify(results, null, 2) + "\n",
      );
    }
  }
}
measure();
