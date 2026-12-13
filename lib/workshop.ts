import { z } from "zod";
import {
  cents,
  elves,
  letter,
  outcomes,
  split,
  unsafe,
  type Letter,
  type Tag,
  type Note,
  type EventData,
  type Elf,
} from "./letter.ts";
import { ask, Problem, inferenceLedger } from "./model.ts";
import { council, pitch, santa } from "./voices.ts";
export { ask, Problem };
// Reject concrete claims before they can enter the streamed record.
// A creative suggestion is welcome, a product specification is not.
export function unsupported(text: string) {
  return /\b\d+(?:\.\d+)? ?in\b|\b(?:\d+(?:\.\d+)?|one|two|three|four|five|six|seven|eight|nine|ten|twelve|few|several|half)[ -]*(?:inch(?:es)?|feet|foot|cm|mm|centimet(?:er|re)s?|met(?:er|re)s?|oz|ounces?|lbs?|grams?|kg|pounds?|hours?|pages?|watts?)\b|\d\s*["″]|\b(?:waterproof|guaranteed|certified|folds (?:down )?(?:in)?to|updates (?:with|automatically)|built[- ]in|battery life|ships with|sold at|rated for|fits all|universal fit)\b/i.test(
    text.normalize("NFKC").replace(/[‐‑–—]/g, "-"),
  );
}
export function dependsOnGear(title: string, letterText: string) {
  const peripheral =
    /\b(?:USB|MIDI|audio interface|external (?:drive|monitor)|plug-?in|webcam|capture card)\b/i.test(
      title,
    );
  const accessory =
    /\b(?:tripods?|mounts?|refills?|attachments?|adapters?|eyepieces?|lenses|lens|straps?|stands?|accessories|accessory|cases?|holders?|filters?|capos?|strings?|chargers?|covers?|racks?)\b/i;
  if (!peripheral && !accessory.test(title)) return false;
  const gear = title.match(
    /\b(telescope|camera|phone|smartphone|guitar|ukulele|violin|tablet|headphones?|bike|bicycle|keyboard|laptop|printer|microscope|console|record player|sewing machine|[a-z]+ pen)\b/i,
  )?.[1];
  const dependency = peripheral
    ? "(?:laptop|computer|desktop PC|PC|MacBook|tablet)"
    : (gear ??
      (/\btripods?\b/i.test(title)
        ? "(?:camera|telescope|smartphone)"
        : /\beyepieces?\b/i.test(title)
          ? "(?:telescope|microscope)"
          : /\bcapos?\b/i.test(title)
            ? "(?:ukulele|guitar)"
            : /\b(?:refills?|adapters?)\b/i.test(title)
              ? "(?:pen|printer|phone|laptop)"
              : null));
  if (!dependency) return false;
  const possession = new RegExp(
    "\\b(?:owns?|has|have|uses?|already got)\\s+(?:(?!(?:no|not|never|about|for|without|wants?|to|with|and|of)\\b)[a-z-]+\\s+){0,3}" +
      dependency +
      "s?\\b",
    "i",
  );
  return !letterText
    .split(/[.!?,;\n]/)
    .some(
      (s) =>
        !/\b(?:not|no|doesn.t|without|wish|wants?|might|maybe)\b/i.test(s) &&
        possession.test(s),
    );
}
const clean = (max: number) =>
  z
    .string()
    .trim()
    .min(2)
    .max(max)
    .refine(
      (s) =>
        !unsafe(s) &&
        !unsupported(s) &&
        !/\b(?:[GL]\d|undefined|null|(?:under|within|maximum|at most) \d+ (?:words|characters))\b/i.test(
          s,
        ),
    );
const kin = [
  "grandma|grandmother|granny|nan|nana",
  "grandpa|grandfather|grandad|granddad",
  "mum|mom|mother|mummy",
  "dad|father|daddy",
  "sister",
  "brother",
  "wife",
  "husband",
  "son",
  "daughter",
  "aunt|auntie",
  "uncle",
  "cousin",
];
const male = "he|him|his|himself";
const female = "she|her|hers|herself";
const has = (words: string, text: string) =>
  new RegExp("\\b(?:" + words + ")s?\\b", "i").test(text);
// Relatives the letter never mentions, and pronouns it never uses. A letter
// about a dad may call him he even when its recipient is she.
export function invents(line: string, text: string) {
  if (kin.some((k) => has(k, line) && !has(k, text))) return true;
  const men = [1, 3, 5, 7, 8, 11].map((i) => kin[i]).join("|") + "|boy|man";
  const women =
    [0, 2, 4, 6, 9, 10].map((i) => kin[i]).join("|") + "|girl|woman";
  return (
    (has(male, line) && !has(male + "|" + men, text)) ||
    (has(female, line) && !has(female + "|" + women, text))
  );
}
// The worked examples in voices.ts must never surface in a real letter.
const borrowed = (line: string, text: string) =>
  ["Otis", "Lin"].some((n) => has(n, line) && !has(n, text));
// A narrow check for explicit English exclusions. Avoid treating any shared
// interest word as proof that two items are identical.
function exclusion(text: string, gift: string) {
  const words = (s: string) =>
    s
      .toLowerCase()
      .replace(/[^\p{L}\p{N}]+/gu, " ")
      .trim()
      .replace(/\b(screen|plastic|sugar) free\b/g, "")
      .replace(/\b(board games?|tabletop games?)\b/g, "tabletopgame")
      .replace(
        /\b(headsets?|earphones?|headphones?|earbuds?|airpods?)\b/g,
        "headphones",
      )
      .replace(
        /\b(cand(?:y|ies)|chocolates?|sweets?|confectionery|gummies)\b/g,
        "sweets",
      )
      .replace(
        /\b(screen(?:s)?|tablets?|smartphones?|ipad|e readers?)\b/g,
        "screen",
      )
      .replace(
        /\b(books?|storybooks?|novels?|paperbacks?|hardcovers?)\b/g,
        "book",
      )
      .replace(
        /\b(?:(?:star|sky|celestial|constellation|navigation) charts?|atlases|atlas|maps?)\b/g,
        "map",
      )
      .replace(/\b(bicycles?|bikes?)\b/g, "bike")
      .replace(/\b(backpacks?|rucksacks?)\b/g, "backpack")
      .replace(/\b(mugs?|coffee cups?)\b/g, "mug")
      .replace(/\b(chess|checkers|backgammon)boards?\b/g, "$1 board")
      .replace(/\b(chess|checkers|backgammon) (?:boards?|sets?)\b/g, "$1 set")
      .replace(/\b(\w+) (?:starter|game|travel) set\b/g, "$1 set");
  const title = " " + words(gift) + " ";
  for (const sentence of text.split(
    /[.!?;,\n]|\s+(?:but|and)\s+(?=(?:no |avoid |skip |already |owns? ))/i,
  )) {
    const match = sentence
      .trim()
      .match(
        /\b((?:already )?owns?|already (?:has|have|got)|has (?:plenty of|enough)|is not interested in|no(?: more)?|avoid|skip|without|hates?|dislikes?|(?:doesn.t|does not|don.t|do not) want|please exclude)\s+(?:another |any |an? |the )?([^.,!?\n;]+)/i,
      );
    if (!match) continue;
    for (const part of match[2].split(/\s+(?:and|or)\s+/i)) {
      const item = words(
        part.split(/\s+(?:but|because|please|for|that|with)\b/i)[0],
      ).replace(/^(?:another |any |an? |the |more )/, "");
      if (!item) continue;
      const root = item.replace(/([^s])s$/, "$1");
      const matches = (word: string) =>
        /^(?:already|own|has)/i.test(match[1])
          ? title.endsWith(" " + word + " ")
          : title.includes(" " + word + " ");
      if (matches(root) || matches(root + "s"))
        return /^(?:already|own|has)/i.test(match[1])
          ? "Already owned"
          : "Excluded";
    }
  }
  return "";
}
export function account(
  raw: {
    gift: string;
    evidence: string;
    price: string;
    currency: Letter["currency"];
    why: string;
  },
  id: Elf,
  input: Letter,
): Tag {
  const cost = cents(raw.price);
  const index = split(input.text).findIndex(
    (s, i) => "L" + (i + 1) + " " + s.trim() === raw.evidence,
  );
  return {
    ...raw,
    id,
    clause: "L" + (index + 1),
    stamp:
      index < 0
        ? "Unknown clause"
        : raw.currency !== input.currency
          ? "Wrong currency"
          : cost <= 0
            ? "Invalid estimate"
            : cost > cents(input.budget)
              ? "Over budget"
              : exclusion(input.text, raw.gift) ||
                (dependsOnGear(raw.gift, input.text)
                  ? "Needs unlisted gear"
                  : ""),
  };
}
const giftKeys = ["G1", "G2", "G3"] as const;
const keywords = (s: string) =>
  new Set(
    (s.toLowerCase().match(/[\p{L}\p{N}]+/gu) || [])
      .filter(
        (w) => w.length >= 4 && !/^(with|from|their|that|this|your)$/.test(w),
      )
      .map((w) => w.replace(/(?:es|s)$/, "").slice(0, 7)),
  );
// Two elves reading the same letter can land on the same object.
export function alike(a: string, b: string) {
  const x = keywords(a),
    y = keywords(b);
  const last = (s: string) => [...keywords(s)].at(-1);
  return (
    (!!last(a) && last(a) === last(b)) ||
    [...x].filter((w) => y.has(w)).length >= 2
  );
}
export function proposesExcludedAction(answer: string, text: string) {
  const directUse = answer.match(
    /\b(?:attach(?:ing)?|connect(?:ing)?|mount(?:ing)?|plug(?:ging)?|pair(?:ing)?|us(?:e|ing)|on (?:their|his|her))\b[^.!?;]{0,38}\b(telescope|smartphone|camera|laptop|microscope|guitar|printer|tablet)\b/i,
  );
  if (directUse && dependsOnGear(directUse[1] + " attachment", text))
    return true;
  const action = answer.match(
    /\b(?:make|build|create|add|give|bring|try|use|buy|design|paint|craft|include|draw|write|choose|pick|pack|print|offer|read|provide)\s+([^.!?;]+)/i,
  )?.[1];
  if (!action) return false;
  const object = action.split(
    /\b(?:without|instead of|rather than|not|over|avoid|no|free of)\b/i,
  )[0];
  return exclusion(text, object) === "Excluded";
}
const digits = (s: string) => s.replace(/[^\d.]/g, "").replace(/\.$/, "");
export async function run(
  raw: Letter,
  emit: (e: EventData) => void,
  signal: AbortSignal,
) {
  const input = letter.parse(raw);
  const ledger = inferenceLedger();
  const lines = split(input.text).map((s) => s.trim());
  const refs = lines.map((_, i) => "L" + (i + 1));
  const quote = (ref: string) => ref + " " + lines[refs.indexOf(ref)];
  const line = (max: number) =>
    clean(max).refine(
      (s) => !borrowed(s, input.text) && !proposesExcludedAction(s, input.text),
    );
  const off = (...said: string[]) => said.some((s) => invents(s, input.text));
  const onWait = (wait: number) => emit({ wait });

  // Three private readings. Each tag is shown as soon as it is tied.
  const idea = z.object({
    evidence: z.enum(refs),
    ideas: z.array(z.string().max(120)).max(5),
    gift: clean(60).refine(
      (s) => !borrowed(s, input.text) && !dependsOnGear(s, input.text),
    ),
    price: z
      .union([z.string(), z.number()])
      .transform((p) => digits(String(p)))
      .refine((p) => cents(p) > 0),
    pitch: line(230),
  });
  const tied: Tag[] = [];
  const tags = await Promise.all(
    elves.map(async (id) => {
      const suggest = async (avoid = "") => {
        const {
          evidence,
          gift,
          price,
          pitch: why,
        } = await ask(
          pitch(id, lines, input.budget + " " + input.currency, avoid),
          idea,
          signal,
          {
            // Two different models, so the elves do not share one imagination.
            route: id === "Bramble" ? "deep" : "lively",
            ledger,
            lapse: (t) => off(t.pitch),
            onWait,
          },
        );
        return account(
          {
            evidence: quote(evidence),
            gift: gift[0].toUpperCase() + gift.slice(1),
            price,
            currency: input.currency,
            why,
          },
          id,
          input,
        );
      };
      let tag = await suggest();
      const twin = tied.find((t) => alike(t.gift, tag.gift));
      if (twin) tag = await suggest(twin.gift);
      tied.push(tag);
      emit({ tag });
      return tag;
    }),
  );
  if (tags.every((t) => t.stamp))
    throw new Problem(
      "No gift cleared the ledger. Edit your letter or try again.",
    );

  // One argument. Each gift is challenged by a rival and answered by its owner.
  const exchange = (owner: Elf) =>
    z.object({
      by: z.enum(elves).refine((by) => by !== owner),
      evidence: z.enum(refs),
      challenge: line(200),
      answer: line(200),
      outcome: z.enum(outcomes),
    });
  const argument = await ask(
    council(lines, tags),
    z.object({
      G1: exchange(tags[0].id),
      G2: exchange(tags[1].id),
      G3: exchange(tags[2].id),
    }),
    signal,
    {
      route: process.env.AI_PROVIDER === "gateway" ? "deep" : "lively",
      ledger,
      // Nobody opens every line the same way or scolds themselves by name.
      lapse: (a) =>
        giftKeys.some((g, i) => {
          const { by, challenge, answer } = a[g];
          return (
            off(challenge, answer) ||
            /^(?:why|how could)\b/i.test(challenge) ||
            challenge.includes(by) ||
            answer.includes(tags[i].id)
          );
        }),
      onWait,
    },
  );
  const notes: Note[] = tags.map((tag, i) => {
    const x = argument[giftKeys[i]];
    return {
      speaker: x.by,
      target: tag.id,
      gift: tag.gift,
      evidence: quote(x.evidence),
      question: x.challenge,
      answer: x.answer,
      outcome: x.outcome,
    };
  });
  emit({ notes });

  // Santa gets unsigned gifts in title order, so neither the elf nor the
  // running order can win the argument.
  const pile = [...tags].sort((a, b) => a.gift.localeCompare(b.gift, "en"));
  const key = (i: number) => giftKeys[i];
  const eligible = pile.flatMap((t, i) => (t.stamp ? [] : [key(i)]));
  const decision = await ask(
    santa(
      lines,
      pile.map((t) => {
        const n = notes.find((n) => n.target === t.id)!;
        return {
          gift: t.gift,
          why: t.why,
          challenge: n.question,
          answer: n.answer,
          outcome: n.outcome,
          stamp: t.stamp,
        };
      }),
    ),
    z.object({
      weighed: z.enum(giftKeys),
      pick: z.enum(eligible),
      reason: line(240),
      tradeoff: line(220),
      moment: line(200),
    }),
    signal,
    {
      route: process.env.AI_PROVIDER === "gateway" ? "deep" : "lively",
      ledger,
      lapse: (v) =>
        off(v.reason, v.tradeoff, v.moment) ||
        /\b(?:elf|elves|bramble|merry|pip)\b/i.test(
          v.reason + v.tradeoff + v.moment,
        ),
      onWait,
    },
  );
  const owner = (g: string) => pile[giftKeys.indexOf(g as "G1")].id;
  const verdict = {
    pick: owner(decision.pick),
    weighed: notes.find((n) => n.target === owner(decision.weighed))!.question,
    reason: decision.reason,
    tradeoff: decision.tradeoff,
    moment: decision.moment,
  };
  emit({ verdict });
  return { tags, notes, verdict };
}
