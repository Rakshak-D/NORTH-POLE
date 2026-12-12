import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { account } from "../lib/workshop.ts";
const json = (path) => JSON.parse(readFileSync(path, "utf8"));
const samples = json("docs/m2/evaluation.json");
assert.equal(samples.length, 16);
for (const mode of ["workshop", "baseline"]) {
  const runs = samples.filter((x) => x.mode === mode);
  const raw = runs.flatMap((x) => {
    assert.equal(x.calls.length, mode === "workshop" ? 5 : 1);
    const ideas = mode === "workshop" ? x.calls.slice(0, 3) : x.calls[0].gifts;
    assert.equal(ideas.length, 3);
    return ideas.map((t) => {
      const tag = x.tags.find(
        (y) =>
          y.gift === t.gift &&
          y.why === t.why &&
          y.evidence === t.evidence &&
          y.price === t.price &&
          y.currency === t.currency,
      );
      assert(tag);
      const result = account(t, tag.id, x.input);
      if (result.stamp !== tag.stamp)
        console.log(
          "Recheck change",
          t.gift,
          tag.stamp,
          "to",
          result.stamp || "eligible",
        );
      if (x.verdict?.pick === tag.id) assert(!result.stamp);
      return result;
    });
  });
  console.log(
    mode,
    "raw proposals",
    raw.length,
    "eligible on final rules",
    raw.filter((t) => !t.stamp).length,
    "rejections",
    raw.filter((t) => t.stamp).map((t) => t.stamp),
  );
}
for (const w of [1440, 390, "revised"]) {
  const { input, events, ms } = json(
    "output/playwright/m2/" + (w === "revised" ? w : "live" + w) + ".json",
  );
  samples.push({
    input,
    ms,
    mode: w === "revised" ? "revision" : "browser",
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
    if (!t.stamp) {
      assert.equal(t.currency, input.currency);
      assert(Number(t.price) > 0 && Number(t.price) <= Number(input.budget));
    }
  }
  if (mode === "baseline") continue;
  assert.equal(notes.length, 3);
  for (const n of notes)
    assert(clauses.some((v, i) => n.evidence === "L" + (i + 1) + " " + v));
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
