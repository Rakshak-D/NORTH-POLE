// Live trials of the hosted council. Fictional letters only. Records reply
// content, status codes and token counts, never headers, prompts or keys.
//   node scripts/council.mjs              fourteen letters, one after another
//   node scripts/council.mjs --pause 30   with half a minute between letters
//   node scripts/council.mjs --crowd 4    four letters at the same moment
import { mkdirSync, writeFileSync, existsSync } from "node:fs";
import { AsyncLocalStorage } from "node:async_hooks";
import { run } from "../lib/workshop.ts";
import { examples } from "../lib/letter.ts";
if (existsSync(".env.local")) process.loadEnvFile(".env.local");
if (process.env.AI_PROVIDER !== "groq" || !process.env.GROQ_API_KEY)
  throw Error("Expected private Groq settings");
const letter = (text, budget, currency) => ({ text, budget, currency });
export const cases = [
  // The seven letters used for M3
  examples[1],
  letter("Ivy loves puzzles and dinosaurs. No sweets.", "4", "USD"),
  letter(
    "Ari makes beats on the train. They already own headphones. Quiet gifts only.",
    "42",
    "CAD",
  ),
  letter(
    "Sol draws maps of imaginary cities. Their desk folds away every evening. No more books.",
    "15",
    "AUD",
  ),
  examples[2],
  letter(
    examples[1].text +
      " No books or maps. I want something we can do together.",
    "900",
    "INR",
  ),
  examples[0],
  // Seven nobody tuned against
  letter(
    "Mina swims in the lake every morning, even in December. She already has a wetsuit. Her hands never warm up after.",
    "35",
    "EUR",
  ),
  letter(
    "My neighbour Sef feeds everyone on our street. He never sits down to eat himself. He has too many pans.",
    "40",
    "USD",
  ),
  letter(
    "Theo is eleven and wants to be a magician. His card tricks go wrong and he laughs. He shares a bedroom with his brother.",
    "20",
    "GBP",
  ),
  letter(
    "Agnes retired from driving the night bus. She still wakes at four. She loves crosswords and hates fuss.",
    "25",
    "GBP",
  ),
  letter("Remy likes plants but kills them all.", "18", "EUR"),
  letter(
    "Priya studies for exams at the kitchen table. Her little cousins climb on everything. No scented candles.",
    "700",
    "INR",
  ),
  letter("Dax is new in town and loves football. He misses home.", "30", "AUD"),
];
const trialContext = new AsyncLocalStorage();
const provider = globalThis.fetch;
globalThis.fetch = async (url, options) => {
  const t = trialContext.getStore();
  const r = await provider(url, options);
  if (!t) return r;
  const data = await r
    .clone()
    .json()
    .catch(() => null);
  const call = {
    at: Date.now() - t.start,
    model: JSON.parse(options.body).model,
    status: r.status,
    tokens: data?.usage?.total_tokens,
  };
  try {
    call.content = JSON.parse(data.choices[0].message.content);
  } catch {
    if (r.ok) call.unreadable = true;
  }
  t.calls.push(call);
  return r;
};
async function trial(index) {
  const start = Date.now(),
    calls = [],
    events = [];
  let error, firstTag;
  try {
    await trialContext.run({ start, calls }, () =>
      run(
        cases[index],
        (e) => {
          if (e.tag) firstTag ??= Date.now() - start;
          events.push(e);
        },
        AbortSignal.timeout(110000),
      ),
    );
  } catch (e) {
    error = /gsk_|Bearer/.test(e.message) ? "withheld" : e.message;
  }
  const r = {
    index,
    input: cases[index],
    ms: Date.now() - start,
    firstTag,
    error,
    calls,
    events,
  };
  const tags = events.filter((e) => e.tag).map((e) => e.tag);
  const notes = events.find((e) => e.notes)?.notes ?? [];
  const v = events.find((e) => e.verdict)?.verdict;
  console.log(
    `\n## ${index} ${r.input.text} [${r.input.budget} ${r.input.currency}] ${r.ms}ms, first tag ${firstTag}ms, ${calls.length} calls ${calls.map((c) => c.status).join(" ")}, ${calls.reduce((n, c) => n + (c.tokens ?? 0), 0)} tokens${error ? " ERROR " + error : ""}`,
  );
  for (const t of tags)
    console.log(
      ` * ${t.id}: ${t.gift} ${t.price} ${t.stamp && "[" + t.stamp + "]"} "${t.why}"`,
    );
  for (const n of notes)
    console.log(
      `   ${n.speaker} > ${n.target}: ${n.question}\n     ${n.target} (${n.outcome}): ${n.answer}`,
    );
  if (v)
    console.log(` SANTA ${v.pick}: ${v.reason} | ${v.tradeoff} | ${v.moment}`);
  return r;
}
const crowd = Number(process.argv[process.argv.indexOf("--crowd") + 1]) || 0;
const only = process.argv.includes("--only")
  ? process.argv[process.argv.indexOf("--only") + 1].split(",").map(Number)
  : cases.map((_, i) => i);
const pause = Number(process.argv[process.argv.indexOf("--pause") + 1]) || 0;
const results = [];
if (crowd)
  results.push(
    ...(await Promise.all(only.slice(0, crowd).map((i) => trial(i)))),
  );
else
  for (const i of only) {
    if (results.length) await new Promise((r) => setTimeout(r, pause * 1000));
    results.push(await trial(i));
  }
const out = process.argv.includes("--out")
  ? process.argv[process.argv.indexOf("--out") + 1]
  : "output/" + (crowd ? "crowd" : "evaluation") + ".json";
mkdirSync("output", { recursive: true });
writeFileSync(out, JSON.stringify(results, null, 2) + "\n");
const ms = results
  .filter((r) => !r.error)
  .map((r) => r.ms)
  .sort((a, b) => a - b);
const calls = results.flatMap((r) => r.calls);
console.log(
  `\n${ms.length}/${results.length} completed. Median ${ms[ms.length >> 1]}ms, slowest ${ms.at(-1)}ms. ${calls.length} calls, ${calls.filter((c) => c.status === 429).length} rate limited and rerouted, ${calls.filter((c) => c.status === 200).length - 5 * ms.length} extra replies.`,
);
