import { z } from "zod";
import { unsafe, type Letter, type Note, type Tag } from "./letter.ts";

export function inspiration(input: Letter, winner: Tag, exchange: Note) {
  return {
    input,
    gift: winner.gift,
    objection: exchange.question,
    response: exchange.answer,
  };
}

export type Inspiration = ReturnType<typeof inspiration>;

// The only playable instructions are authored here. Model text describes
// imaginary scenes, never equipment, links, real errands or purchases.
const fragment = (limit: number) =>
  z
    .string()
    .trim()
    .min(3)
    .max(limit)
    .refine(
      (s) =>
        !unsafe(s) &&
        !/[<>{}\u0000-\u001f\u202a-\u202e\u2066-\u2069]|www|:\/\/|\w\.\w/i.test(
          s,
        ),
    )
    .refine(
      (s) =>
        !/\b(?:buy|paid|order|ordered|booked|reserve|reserved|ship|delivered|download|upload|click|visit|drive|climb|jump|run|walk|stand|fetch|meet|send|bring|grab|install|purchase|pay|password|screen|online|internet|phone|computer|app|tablet|laptop|camera|remember|yesterday|last year|we used to|our first|when we|call me|website|text me|email|paid|reserved|promise|exercise|race|hike|outdoors|stairs|sprint|dance|swim|equipment|real money|address|telephone)\b/i.test(
          s,
        ),
    );
const path = z.strictObject({
  place: fragment(34),
  mystery: fragment(108).refine((s) => s.endsWith("?")),
  twist: fragment(112).refine((s) => s.endsWith("?")),
});
export const adventure = z
  .strictObject({
    title: fragment(44),
    mode: z.enum(["mosaic", "relay"]),
    word: z
      .string()
      .trim()
      .regex(/^[a-zA-Z]{4,8}$/)
      .refine(
        (s) =>
          fragment(8).safeParse(s).success &&
          new Set(s.toUpperCase()).size >= 3,
      ),
    left: path,
    right: path,
    invitation: fragment(120),
  })
  .refine((a) => {
    const keys = [
      a.left.place,
      a.right.place,
      a.left.mystery,
      a.right.mystery,
      a.left.twist,
      a.right.twist,
    ].map((s) => s.toLowerCase().replace(/[^\p{L}]/gu, ""));
    return (
      new Set(keys).size === keys.length &&
      !a.title.toLowerCase().includes(a.word.toLowerCase())
    );
  });
export const storyResult = z.strictObject({ story: adventure.nullable() });
export type Adventure = z.infer<typeof adventure>;

export const dedication = z
  .string()
  .trim()
  .max(120)
  .refine(
    (s) =>
      !unsafe(s) &&
      !/[<>\u0000-\u001f\u202a-\u202e\u2066-\u2069]|www|:\/\//i.test(s),
  );
export type Parcel = { story: Adventure; note: string };
export function puzzle(word: string) {
  const answer = word.toUpperCase();
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
  const letters = Array.from(new Set(answer));
  let seed =
    Array.from(answer).reduce((n, c) => n * 31 + c.charCodeAt(0), 17) >>> 0;
  function next(size: number) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return Math.floor((seed / 4294967296) * size);
  }
  const rest = Array.from(alphabet).filter((c) => !letters.includes(c));
  while (letters.length < 12)
    letters.push(rest.splice(next(rest.length), 1)[0]);
  for (let i = letters.length - 1; i > 0; i--) {
    const j = next(i + 1);
    [letters[i], letters[j]] = [letters[j], letters[i]];
  }
  const code = Array.from(answer, (c) => letters.indexOf(c) + 1);
  return { letters, code };
}
