import type { Adventure } from "./adventure.ts";

// A deterministic visual identity for any valid generated gift. Nothing here
// reads model text into markup: words only select among authored constants.
export type Motif =
  "stars" | "leaf" | "notes" | "steam" | "pages" | "wing" | "gear" | "snow";
export type Palette = {
  name: string;
  paper: string;
  ink: string;
  deep: string;
  mid: string;
  accent: string;
  glow: string;
};
export type Look = {
  motif: Motif;
  palette: Palette;
  face: "serif" | "script" | "slab";
  turn: number;
};

const buckets: [Motif, RegExp][] = [
  [
    "stars",
    /\b(?:star|stars|night|moon|sky|cloud|clouds|space|planet|comet|observ\w*|telescope|constellation)\b/i,
  ],
  [
    "wing",
    /\b(?:bird|birds|feather|feathers|wing|wings|flight|fly|flying|nest|owl|kite|butterfl\w*)\b/i,
  ],
  [
    "leaf",
    /\b(?:garden|plant|plants|leaf|leaves|seed|seeds|flower|flowers|forest|moss|tree|trees|herb|herbs|meadow|fern)\b/i,
  ],
  [
    "notes",
    /\b(?:music|song|songs|sing|singing|melody|piano|guitar|violin|tune|lullaby|drum|choir|whistle|note|notes)\b/i,
  ],
  [
    "steam",
    /\b(?:bread|dough|oven|kitchen|soup|cook|bake|baking|tea|coffee|pantry|spice|pasta|cocoa|stove|bowl|flavou?r)\b/i,
  ],
  [
    "pages",
    /\b(?:book|books|story|stories|page|pages|library|poem|poet|sketch\w*|drawing|paint\w*|pencil|ink|write|writing|puzzle|riddle|map)\b/i,
  ],
  [
    "gear",
    /\b(?:clock|gear|gears|machine|robot|tool|tools|engine|wheel|train|watch|mechanic\w*|invent\w*|build\w*|workshop|fossil|stone|bone|bones)\b/i,
  ],
];
export const palettes: Palette[] = [
  {
    name: "Pine & brass",
    paper: "#fff8e6",
    ink: "#1f2a26",
    deep: "#17382f",
    mid: "#255347",
    accent: "#c98a1d",
    glow: "#f1c35a",
  },
  {
    name: "Cranberry & cream",
    paper: "#fff6ea",
    ink: "#2c1a1e",
    deep: "#4a1523",
    mid: "#882639",
    accent: "#b9852a",
    glow: "#f0c06a",
  },
  {
    name: "Midnight & gold",
    paper: "#fbf6e8",
    ink: "#16202f",
    deep: "#14243a",
    mid: "#2b4466",
    accent: "#b8841c",
    glow: "#f3c660",
  },
  {
    name: "Plum & rose",
    paper: "#fff5f0",
    ink: "#2b1b2a",
    deep: "#3d1d44",
    mid: "#7a3b6b",
    accent: "#b6603d",
    glow: "#f0b27f",
  },
  {
    name: "Teal & copper",
    paper: "#fbf7ea",
    ink: "#16282b",
    deep: "#12383c",
    mid: "#1f6469",
    accent: "#a85a2c",
    glow: "#eba76a",
  },
  {
    name: "Ink & ember",
    paper: "#fff7ea",
    ink: "#241915",
    deep: "#2c1d18",
    mid: "#7c3b21",
    accent: "#c0701c",
    glow: "#f2b560",
  },
];
const faces = ["serif", "script", "slab"] as const;
const paletteBy: Record<Motif, number> = {
  stars: 2,
  wing: 4,
  leaf: 0,
  notes: 3,
  steam: 5,
  pages: 1,
  gear: 5,
  snow: 2,
};

function hash(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++)
    h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}
export function look(story: Adventure): Look {
  const words = [
    story.title,
    story.word,
    story.left.place,
    story.right.place,
    story.left.mystery,
    story.right.mystery,
  ].join(" ");
  const seed = hash(story.title.toLowerCase() + "|" + story.word.toLowerCase());
  // The interest the text mentions most often wins; ties keep authored order.
  const score = (re: RegExp) =>
    (words.match(new RegExp(re.source, "gi")) ?? []).length;
  const found = buckets
    .map(([m, re]) => [m, score(re)] as const)
    .filter(([, n]) => n > 0)
    .sort((x, y) => y[1] - x[1])[0];
  const motif: Motif = found ? found[0] : "snow";
  // The same interest keeps a family of colours, the seed nudges within it.
  const index =
    found && seed % 3 === 0 ? seed % palettes.length : paletteBy[motif];
  return {
    motif,
    palette: palettes[index],
    face: faces[(seed >>> 3) % faces.length],
    turn: ((seed >>> 7) % 9) - 4,
  };
}

// Single-colour line art in a 48 x 48 box, drawn with currentColor. Constant
// strings only, so there is no path from generated text to the document.
export const art: Record<Motif, string> = {
  stars:
    '<path d="M24 5l4.4 12.1L41 18l-10 8 3.4 13L24 31.8 13.6 39 17 26 7 18l12.6-.9z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><circle cx="9" cy="8" r="1.6" fill="currentColor"/><circle cx="40" cy="38" r="1.6" fill="currentColor"/>',
  wing: '<path d="M6 30c8-1 12-5 14-12 2 6 6 10 14 11-6 1-9 4-10 9-2-4-6-7-18-8z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M20 18c4-6 11-9 20-8-3 5-8 9-14 10" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>',
  leaf: '<path d="M8 40C8 20 20 8 40 8c0 20-12 32-32 32z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M8 40L30 18M20 28v-9M26 22h10" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
  notes:
    '<path d="M18 36V10l20-4v26" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><ellipse cx="13" cy="36" rx="6" ry="4.5" fill="none" stroke="currentColor" stroke-width="2"/><ellipse cx="33" cy="32" rx="6" ry="4.5" fill="none" stroke="currentColor" stroke-width="2"/>',
  steam:
    '<path d="M14 40h20M12 30h24c0 7-5 10-12 10s-12-3-12-10z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M18 24c-3-4 3-6 0-10M26 24c-3-4 3-6 0-10M34 24c-3-4 3-6 0-10" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
  pages:
    '<path d="M6 10c7-2 13-1 18 3 5-4 11-5 18-3v28c-7-2-13-1-18 3-5-4-11-5-18-3z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M24 13v28" stroke="currentColor" stroke-width="2"/>',
  gear: '<circle cx="24" cy="24" r="7" fill="none" stroke="currentColor" stroke-width="2"/><path d="M24 5v6M24 37v6M5 24h6M37 24h6M10.6 10.6l4.2 4.2M33.2 33.2l4.2 4.2M37.4 10.6l-4.2 4.2M14.8 33.2l-4.2 4.2" stroke="currentColor" stroke-width="3" stroke-linecap="round"/>',
  snow: '<path d="M24 5v38M7.5 14.5l33 19M7.5 33.5l33-19" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M19 8l5 4 5-4M19 40l5-4 5 4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
};
export function mark(motif: Motif, size = 48, extra = "") {
  return (
    '<svg class="mark ' +
    extra +
    '" viewBox="0 0 48 48" width="' +
    size +
    '" height="' +
    size +
    '" aria-hidden="true" focusable="false">' +
    art[motif] +
    "</svg>"
  );
}
// Colours are authored constants (hex only), checked here so a future edit
// cannot smuggle markup into the style block.
export function tokens(p: Palette) {
  for (const v of [p.paper, p.ink, p.deep, p.mid, p.accent, p.glow])
    if (!/^#[0-9a-f]{6}$/i.test(v)) throw Error("Invalid palette");
  return `--paper:${p.paper};--ink:${p.ink};--deep:${p.deep};--mid:${p.mid};--accent:${p.accent};--glow:${p.glow}`;
}
