// Offline check of the recorded runs. Reads docs/m4 and the shipped recording
// and spends no quota. It proves the rules held, not that the gifts are good.
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { account, invents, unsupported } from "../lib/workshop.ts";
import { cents, split } from "../lib/letter.ts";
const read = (path) => JSON.parse(readFileSync(path, "utf8"));
const sets = {
  evaluation: read("docs/m4/evaluation.json"),
  crowd: existsSync("docs/m4/crowd.json") ? read("docs/m4/crowd.json") : [],
  spent: read("docs/m4/daily-limit-spent.json"),
  recording: [read("public/recorded.json")],
};
for (const [name, runs] of Object.entries(sets)) {
  const count = { finished: 0, stamped: 0, hold: 0, bend: 0, concede: 0 };
  const picks = { Bramble: 0, Merry: 0, Pip: 0 };
  for (const { input, events, error } of runs) {
    if (error) continue;
    count.finished++;
    const tags = events.filter((e) => e.tag).map((e) => e.tag);
    const { notes } = events.find((e) => e.notes);
    const { verdict } = events.find((e) => e.verdict);
    const lines = split(input.text).map((s, i) => `L${i + 1} ${s.trim()}`);
    assert.equal(tags.length, 3);
    assert.equal(new Set(tags.map((t) => t.id)).size, 3);
    for (const t of tags) {
      assert(lines.includes(t.evidence));
      assert.equal(account(t, t.id, input).stamp, t.stamp);
      assert(!unsupported(t.gift + " " + t.why));
      if (t.stamp) count.stamped++;
    }
    for (const n of notes) {
      assert(lines.includes(n.evidence));
      assert.notEqual(n.speaker, n.target);
      count[n.outcome]++;
    }
    const winner = tags.find((t) => t.id === verdict.pick);
    assert(winner && !winner.stamp);
    assert(cents(winner.price) <= cents(input.budget));
    assert(notes.some((n) => n.question === verdict.weighed));
    picks[verdict.pick]++;
    const said = [
      ...tags.map((t) => t.why),
      ...notes.flatMap((n) => [n.question, n.answer]),
      verdict.reason,
      verdict.tradeoff,
      verdict.moment,
    ];
    for (const s of said)
      if (invents(s, input.text))
        console.log("  unmentioned person or pronoun:", s);
  }
  console.log(name, runs.length, "runs", JSON.stringify({ ...count, picks }));
}
console.log("Quotations, budgets, stamps and verdicts are consistent.");
