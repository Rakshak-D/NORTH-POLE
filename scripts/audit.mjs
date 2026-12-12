import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  account,
  unsupported,
  proposesExcludedAction,
} from "../lib/workshop.ts";
import { cents, split } from "../lib/letter.ts";
const json = (p) => JSON.parse(readFileSync(p, "utf8"));
const cases = json("docs/m3/groq.json");
assert.equal(cases.length, 7);
const counts = {
  calls: 0,
  completed: 0,
  raw: 0,
  rawMoney: 0,
  proposed: 0,
  money: 0,
  eligible: 0,
  reviews: 0,
};
const costs = (t, input) =>
  t.currency === input.currency &&
  cents(t.price) > 0 &&
  cents(t.price) <= cents(input.budget);
function check({ input, events, ms }, label) {
  const tags = events.filter((e) => e.tag).map((e) => e.tag);
  assert.equal(tags.length, 3);
  const evidence = split(input.text).map(
    (s, i) => "L" + (i + 1) + " " + s.trim(),
  );
  for (const tag of tags) {
    assert(evidence.includes(tag.evidence));
    if (!tag.stamp) assert(costs(tag, input));
  }
  const notes = events.find((e) => e.notes).notes;
  assert.equal(notes.length, 3);
  for (const n of notes) {
    assert(evidence.includes(n.evidence));
    assert(
      tags.some(
        (t) => t.id === n.target && t.gift === n.gift && t.id !== n.speaker,
      ),
    );
    assert(!unsupported(n.question) && !unsupported(n.answer));
  }
  const v = events.at(-1).verdict;
  assert(notes.some((n) => n.question === v.weighed));
  const winner = tags.find((t) => t.id === v.pick);
  assert(winner && !winner.stamp && !account(winner, winner.id, input).stamp);
  console.log(
    label,
    ms ?? "-",
    "ms",
    winner.id,
    winner.gift,
    winner.price,
    winner.currency,
  );
  return { tags, notes };
}
for (const trial of cases) {
  const { input, index, calls } = trial;
  counts.calls += calls.length;
  for (const { content: t } of calls)
    if (t?.gift) {
      counts.raw++;
      if (costs(t, input)) counts.rawMoney++;
    }
  if (trial.error) {
    console.log(index, trial.error);
    continue;
  }
  counts.completed++;
  const { tags, notes } = check(trial, "Trial " + index);
  for (const t of tags) {
    counts.proposed++;
    if (costs(t, input)) counts.money++;
    if (!t.stamp) counts.eligible++;
    const stamp = account(t, t.id, input).stamp;
    if (stamp !== t.stamp) console.log("Final rules change", t.gift, stamp);
    if (/under \d+ words/i.test(t.why))
      console.log("Final rules reject instruction echo", t.gift);
  }
  for (const n of notes) {
    counts.reviews++;
    if (proposesExcludedAction(n.answer, input.text))
      console.log("Final rules reject excluded action", n.answer);
  }
}
console.log(counts);
console.log("Median ms", cases.map((t) => t.ms).sort((a, b) => a - b)[3]);
for (const file of ["live1440", "live390", "revised"])
  check(json("output/playwright/m3/" + file + ".json"), file);
check(json("docs/m3/stream.json"), "HTTP");
for (const trial of json("docs/m3/concurrent.json")) {
  if (trial.error) console.log("Concurrent failure", trial.index, trial.error);
  else check(trial, "Concurrent " + trial.index);
}
console.log(
  "All completed runs passed the reference, eligible-price and winner assertions.",
);
