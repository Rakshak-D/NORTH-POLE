import { expect, test } from "vitest";
import run from "../public/recorded.json";
import { collector, rows, sequence } from "./reading";
import { letter } from "../lib/letter";
const open = () => collector(letter.parse(run.input));
const [a, b, c, d, e] = run.events;
const notes = d.notes ?? [];
test("delayed tags gate the decision and preserve the actual arrival order", () => {
  const add = open();
  expect(add(e).verdict).toBeUndefined();
  expect(add(d).notes).toHaveLength(0);
  add(b);
  expect(sequence(add(a))).toHaveLength(2);
  const book = add(c);
  expect(book.verdict).toEqual(e.verdict);
  expect(sequence(book).map((x) => x.line)).toEqual([
    b.tag?.why,
    a.tag?.why,
    c.tag?.why,
    ...notes.flatMap((n) => [n.question, n.answer]),
  ]);
});
test("stamped gifts cannot win", () => {
  const add = open();
  add({ tag: { ...a.tag, stamp: "Over budget" } });
  add(b);
  add(c);
  add(d);
  expect(() => add(e)).toThrow();
});
test("malformed or repeated proposals cannot move the cursor", () => {
  const add = open();
  add(a);
  for (const bad of [
    a,
    { tag: null },
    { tag: { ...b.tag, evidence: "L1 wrong" } },
    { tag: { ...b.tag, price: "41" } },
    { notes: [] },
  ])
    expect(() => add(bad)).toThrow();
});
test("challenge stays tied to actual owner and exact gift", () => {
  const add = open();
  add(a);
  add(b);
  add(c);
  expect(() =>
    add({ notes: notes.map((n) => ({ ...n, gift: "Other" })) }),
  ).toThrow();
});
test("preserve adjustment and concession", () => {
  const add = open();
  add(c);
  add(b);
  add(a);
  const book = add({
    notes: notes.map((n, i) => (i === 1 ? { ...n, outcome: "bend" } : n)),
  });
  expect(
    sequence(book)
      .filter((t) => t.reply)
      .map((t) => t.note?.outcome),
  ).toEqual(["concede", "bend", "concede"]);
});
test("split Unicode and unterminated last row", async () => {
  const bytes = new TextEncoder().encode(
    run.events.map((x) => JSON.stringify(x)).join("\n"),
  );
  const stream = new ReadableStream({
    start(c) {
      for (const n of bytes) c.enqueue(Uint8Array.of(n));
      c.close();
    },
  });
  const all = [];
  for await (const row of rows(stream)) all.push(row);
  expect(all).toEqual(run.events);
});
