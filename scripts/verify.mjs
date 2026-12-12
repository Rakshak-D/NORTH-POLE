import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const json = (path) => JSON.parse(readFileSync(path, "utf8"));
const samples = json("docs/evaluation.json");
assert.equal(samples.length, 10);
for (const w of [1440, 390]) {
  const { input, events, ms } = json("output/playwright/live" + w + ".json");
  samples.push({
    input,
    ms,
    mode: "browser",
    tags: events.filter((e) => e.tag).map((e) => e.tag),
    notes: events.find((e) => e.notes).notes,
    verdict: events.at(-1).verdict,
  });
}
for (const { input, tags, notes, verdict, mode } of samples) {
  assert.equal(tags.length, 3);
  const clauses = input.text.split(/(?<=[.!?])\s+/);
  for (const t of tags) {
    assert.equal(
      t.evidence,
      t.clause + " " + clauses[Number(t.clause.slice(1)) - 1],
    );
    assert.equal(t.currency, input.currency);
    assert(Number(t.price) > 0 && Number(t.price) <= Number(input.budget));
  }
  if (mode === "baseline") continue;
  assert.equal(notes.length, 3);
  for (const n of notes)
    assert(
      tags.some(
        (t) => t.id === n.target && t.gift === n.gift && t.id !== n.speaker,
      ),
    );
  assert(notes.some((n) => n.question === verdict.weighed));
  assert(tags.some((t) => t.id === verdict.pick && !t.stamp));
}
for (const mode of ["workshop", "baseline", "browser"]) {
  const group = samples.filter((a) => a.mode === mode);
  const times = group.map((a) => a.ms).sort((a, b) => a - b);
  console.log(
    mode,
    times,
    "ms, eligible",
    group.flatMap((a) => a.tags.filter((t) => !t.stamp)).length,
  );
}
console.log(
  "Recorded clause references, competing gift IDs, prices, cited questions and verdict eligibility passed.",
);
