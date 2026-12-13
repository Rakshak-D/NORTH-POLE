import { expect, test } from "vitest";
import { readFileSync, readdirSync } from "node:fs";
import { adventure } from "./adventure.ts";
import { look, palettes, tokens, art, mark, type Motif } from "./keepsake.ts";
import { postDocument } from "../app/post";

const lum = (hex: string) => {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const [r, g, b] = c.map((v) =>
    v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4,
  );
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const ratio = (a: string, b: string) => {
  const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m);
  return (x + 0.05) / (y + 0.05);
};
const story = adventure.parse({
  title: "Tiny Flight",
  mode: "mosaic",
  word: "bird",
  left: {
    place: "rainy bus",
    mystery: "What tiny wing pattern should you draw on a pixel bird?",
    twist: "What if a tiny musical note floats beside the bird?",
  },
  right: {
    place: "cozy attic",
    mystery: "What tiny feather should you sketch on a miniature pad?",
    twist:
      "What if a whispering grandma silhouette appears behind the feather?",
  },
  invitation: "Shall we imagine a feathered bird perched on a window?",
});

test("every palette is readable where the gift uses it", () => {
  for (const p of palettes) {
    expect(
      ratio(p.ink, p.paper),
      p.name + " ink on paper",
    ).toBeGreaterThanOrEqual(7);
    expect(
      ratio(p.mid, p.paper),
      p.name + " heading on paper",
    ).toBeGreaterThanOrEqual(4.5);
    expect(
      ratio(p.ink, p.glow),
      p.name + " button label",
    ).toBeGreaterThanOrEqual(7);
    expect(
      ratio(p.paper, p.mid),
      p.name + " paper on mid",
    ).toBeGreaterThanOrEqual(4.5);
    expect(
      ratio(p.glow, p.deep),
      p.name + " glow on deep",
    ).toBeGreaterThanOrEqual(4.5);
    expect(() => tokens(p)).not.toThrow();
  }
  expect(() => tokens({ ...palettes[0], glow: "red;}</style>" })).toThrow();
});
test("the theme is deterministic and always valid", () => {
  expect(look(story)).toEqual(look(structuredClone(story)));
  expect(look(story).motif).toBe("wing");
  const kitchen = {
    ...story,
    title: "Warm Play",
    word: "bread",
    left: {
      ...story.left,
      place: "pantry shelf",
      mystery: "What secret flavor could rise from the dough?",
    },
  };
  expect(look(kitchen as typeof story).motif).not.toBe("wing");
  for (const f of readdirSync("output/gift").filter(
    (n) => /^base-.+\.json$/.test(n) && !/sam/.test(n),
  )) {
    const j = JSON.parse(readFileSync("output/gift/" + f, "utf8"));
    const s = adventure.safeParse(j.story ?? j);
    if (!s.success) continue;
    const l = look(s.data);
    expect(palettes).toContain(l.palette);
    expect(Object.keys(art)).toContain(l.motif);
    expect(Math.abs(l.turn)).toBeLessThanOrEqual(4);
  }
});
test("line art is authored constants only", () => {
  for (const m of Object.keys(art) as Motif[]) {
    expect(art[m]).not.toMatch(/<script|on\w+=|href|src=|<style|url\(/i);
    expect(mark(m)).toContain("<svg");
  }
});
test("the offline gift stays offline and keeps generated words out of code", () => {
  const html = postDocument(
    story,
    crypto.randomUUID(),
    "Bring your best wing & a pencil",
    "A5 sketchbook",
  );
  expect(html).not.toMatch(
    /https?:|url\((?!#)|<link|<img|<iframe|\bsrc=|\bhref=|style="/i,
  );
  expect(html.match(/<script/g)).toHaveLength(1);
  expect(html).toContain("Bring</span> <span>your");
  expect(html).toContain("wing</span> <span>&amp;");
  const inScript = html.slice(html.indexOf("<script"));
  for (const w of [
    story.title,
    story.left.mystery,
    story.invitation,
    "sketchbook",
  ])
    expect(inScript).not.toContain(w);
  // The secret word appears only in the answer strip and the check, never beside the code.
  expect(html.match(/BIRD/g)!.length).toBeLessThanOrEqual(3);
});
