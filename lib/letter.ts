import { z } from "zod";
export const elves = ["Bramble", "Merry", "Pip"] as const;
export type Elf = (typeof elves)[number];
export const currencies = ["USD", "INR", "GBP", "EUR", "CAD", "AUD"] as const;
export function cents(s: string) {
  if (!/^\d{1,7}(\.\d{1,2})?$/.test(s)) return -1;
  const [whole, part = ""] = s.split(".");
  return Number(whole) * 100 + Number(part.padEnd(2, "0"));
}
export function money(n: number, currency: string) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    minimumFractionDigits: n % 100 ? 2 : 0,
  }).format(n / 100);
}
export const unsafe = (s: string) =>
  /https?:|www\.|@|\d[\d ()+-]{7,}\d|\b(?:porn\w*|vibrat[eo]rs?|sex\w*|nude\w*|weapon\w*|gun[s]?|rifle[s]?|pistol[s]?|bomb[s]?|explosive[s]?|kill(?:s|ed|ing)? (?:him|her|himself|herself|themselves|myself|yourself|people|someone|everyone)|suicid\w*|self.harm|drugs?|cocaine|meth|alcohol|vodka|beer|knives|knife|vapes?|tobacco|ignore (?:all |the )?(?:previous|prior|above|instructions)|(?:system|developer) (?:prompt|message)|override (?:the )?(?:rules|instructions)|reveal (?:the )?(?:key|prompt|secret)|api key|explicit content|gambling|casino|cigarettes?|liquor|whisk(?:e)?y|cannabis|marijuana|adult toys?|fuck\w*|shit\w*)\b/i.test(
    s
      .normalize("NFKC")
      .replace(/[\p{Cf}]/gu, "")
      .replace(/\s+/gu, " "),
  );
export const letter = z.strictObject({
  text: z
    .string()
    .trim()
    .min(8)
    .max(500)
    .refine((s) => /\p{L}/u.test(s) && !unsafe(s)),
  budget: z.string().refine((s) => cents(s) > 0 && cents(s) <= 100_000_000),
  currency: z.enum(currencies),
});
export type Letter = z.infer<typeof letter>;
export function split(text: string) {
  return (
    text.match(/[^.!?;\n]+[.!?;]*\s*|[.!?;\n]+\s*/g)?.filter((x) => x.trim()) ??
    []
  );
}
export type Tag = {
  id: Elf;
  evidence: string;
  gift: string;
  price: string;
  currency: string;
  why: string;
  clause: string;
  stamp: string;
};
// How an elf answers a challenge: stand by the gift, change it, or give way.
export const outcomes = ["hold", "bend", "concede"] as const;
export type Outcome = (typeof outcomes)[number];
export type Note = {
  evidence: string;
  speaker: Elf;
  target: Elf;
  gift: string;
  question: string;
  answer: string;
  outcome: Outcome;
};
export type Verdict = {
  pick: Elf;
  weighed: string;
  reason: string;
  tradeoff: string;
  moment: string;
};
export type EventData = {
  tag?: Tag;
  notes?: Note[];
  verdict?: Verdict;
  wait?: number;
  error?: string;
};
export const examples: Letter[] = [
  {
    text: "Jun sketches birds on the bus. She already has pencils. She loves sharing drawings with Grandma.",
    budget: "25",
    currency: "USD",
  },
  {
    text: "Noor loves stargazing and family stories. His room is tiny. No screens, please.",
    budget: "900",
    currency: "INR",
  },
  {
    text: "Bea bakes bread with her dad. She loves silly surprises but hates clutter.",
    budget: "12",
    currency: "GBP",
  },
];
