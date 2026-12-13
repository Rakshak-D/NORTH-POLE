import { z } from "zod";
import {
  elves,
  outcomes,
  currencies,
  split,
  cents,
  type Letter,
  type Tag,
  type Note,
  type Verdict,
} from "../lib/letter";

const word = z.string().trim().min(1),
  elf = z.enum(elves);
const wire = z.union([
  z.strictObject({ wait: z.number().positive() }),
  z.strictObject({ error: word }),
  z.strictObject({
    tag: z.object({
      id: elf,
      clause: word,
      gift: word,
      evidence: word,
      price: z.string(),
      currency: z.enum(currencies),
      why: word,
      stamp: z.string(),
    }),
  }),
  z.strictObject({
    notes: z
      .array(
        z.object({
          speaker: elf,
          target: elf,
          question: word,
          answer: word,
          gift: word,
          evidence: word,
          outcome: z.enum(outcomes),
        }),
      )
      .length(elves.length),
  }),
  z.strictObject({
    verdict: z.object({
      pick: elf,
      weighed: word,
      reason: word,
      tradeoff: word,
      moment: word,
    }),
  }),
]);
export type RecordBook = {
  tags: Tag[];
  notes: Note[];
  verdict?: Verdict;
  queue?: number;
  error?: string;
};
export const empty: RecordBook = { tags: [], notes: [] };

// Buffer dependencies locally. A premature decision must never unlock a seal.
export function collector(input: Letter) {
  const passages = split(input.text).map(
    (s, i) => "L" + (i + 1) + " " + s.trim(),
  );
  const tags: Tag[] = [];
  let notes: Note[] | undefined, verdict: Verdict | undefined;
  return (raw: unknown): RecordBook => {
    const e = wire.parse(raw);
    if ("tag" in e) {
      const t = e.tag;
      if (
        tags.some((x) => x.id === t.id) ||
        (!t.stamp &&
          (t.currency !== input.currency ||
            cents(t.price) <= 0 ||
            cents(t.price) > cents(input.budget) ||
            !passages.includes(t.evidence) ||
            !t.evidence.startsWith(t.clause + " ")))
      )
        throw Error();
      tags.push(t);
    }
    if ("notes" in e) {
      if (
        notes ||
        new Set(e.notes.map((n) => n.target)).size !== elves.length ||
        e.notes.some(
          (n) => n.speaker === n.target || !passages.includes(n.evidence),
        )
      )
        throw Error();
      notes = e.notes;
    }
    if ("verdict" in e) {
      if (verdict) throw Error();
      verdict = e.verdict;
    }
    const ready = tags.length === elves.length && notes;
    if (ready) {
      if (
        ready.some(
          (n) => !tags.some((t) => t.id === n.target && t.gift === n.gift),
        )
      )
        throw Error();
      const decision = verdict;
      if (
        decision &&
        (!tags.some((t) => t.id === decision.pick && !t.stamp) ||
          !ready.some((n) => n.question === decision.weighed))
      )
        throw Error();
    }
    return {
      tags: [...tags],
      notes: ready || [],
      verdict: ready ? verdict : undefined,
      queue: "wait" in e ? e.wait : undefined,
      error: "error" in e ? e.error : undefined,
    };
  };
}
export type Turn = {
  tag: Tag;
  speaker: Tag["id"];
  line: string;
  evidence: string;
  note?: Note;
  reply?: boolean;
};
export function sequence({ tags, notes }: RecordBook): Turn[] {
  return [
    ...tags.map((tag) => ({
      tag,
      speaker: tag.id,
      line: tag.why,
      evidence: tag.evidence,
    })),
    ...notes.flatMap((note) => {
      const tag = tags.find((t) => t.id === note.target);
      if (!tag) throw Error("Missing gift");
      const shared = { tag, note, evidence: note.evidence };
      return [
        { ...shared, speaker: note.speaker, line: note.question },
        { ...shared, speaker: note.target, line: note.answer, reply: true },
      ];
    }),
  ];
}

export async function* rows(body: ReadableStream<Uint8Array<ArrayBuffer>>) {
  const reader = body.pipeThrough(new TextDecoderStream()).getReader();
  let pending = "";
  try {
    while (true) {
      const chunk = await reader.read();
      if (chunk.done) break;
      const parts = (pending + chunk.value).split("\n");
      pending = parts.pop() ?? "";
      for (const row of parts) if (row.trim()) yield JSON.parse(row);
    }
    if (pending.trim()) yield JSON.parse(pending);
  } finally {
    await reader.cancel().catch(() => {});
  }
}
