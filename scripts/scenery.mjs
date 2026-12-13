// Generates the post office scenery as original vector paper-cut art: node scripts/scenery.mjs
// Everything here is drawn from primitives. No generated imagery, no third-party artwork.
import { writeFileSync, mkdirSync } from "node:fs";
mkdirSync("public/world", { recursive: true });
let seed = 7;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const f = (n) => Math.round(n * 10) / 10;
const svg = (w, h, body, extra = "") =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" ${extra}>${body}</svg>\n`;
const shadow = (id, dy = -6, blur = 7, o = 0.45) =>
  `<filter id="${id}" x="-10%" y="-30%" width="120%" height="160%"><feDropShadow dx="0" dy="${dy}" stdDeviation="${blur}" flood-color="#050d1c" flood-opacity="${o}"/></filter>`;
const lift = (id, dy = 5, blur = 3, o = 0.35) =>
  `<filter id="${id}" x="-10%" y="-10%" width="125%" height="130%"><feDropShadow dx="0" dy="${dy}" stdDeviation="${blur}" flood-color="#050d1c" flood-opacity="${o}"/></filter>`;
// Scenery that is scaled by the delivery dolly must not carry SVG filters: Firefox re-rasterises
// them on every frame (measured ~10 s vs ~3 s). Replace each filtered group with stacked hard
// offset copies in the shadow colour, which also reads as paper-cut. The still room keeps real filters.
const flat = (svgText) => {
  const dys = { s: [-2, -5, -9], l: [3, 6], l2: [2, 4] };
  const out = svgText.replace(/<g filter="url\(#(\w+)\)">((?:(?!<g[ >]).)*?)<\/g>/g, (_, id, inner) => {
    const dark = inner.replace(/fill="[^"]*"/g, 'fill="#050d1c"').replace(/stroke="[^"]*"/g, 'stroke="#050d1c"');
    const ds = dys[id] || [3];
    return ds.map((dy, i) => `<g transform="translate(0 ${dy})" opacity="${(0.34 / (i + 1)).toFixed(2)}">${dark}</g>`).join("") + `<g>${inner}</g>`;
  });
  return out.replace(/<filter id="\w+"[^>]*>.*?<\/filter>/g, "");
};
// A pine as stacked tiers.
function pine(x, base, h, w) {
  const tiers = 4, parts = [];
  for (let i = 0; i < tiers; i++) {
    const top = base - h + (h * i) / (tiers + 0.6), bot = base - h * (1 - (i + 1.35) / (tiers + 0.6));
    const half = (w / 2) * ((i + 1.2) / (tiers + 0.2));
    parts.push(`M${f(x)} ${f(top)}L${f(x + half)} ${f(bot)}L${f(x - half)} ${f(bot)}Z`);
  }
  parts.push(`M${f(x - w * 0.04)} ${f(base - h * 0.1)}h${f(w * 0.08)}v${f(h * 0.12)}h${f(-w * 0.08)}Z`);
  return parts.join("");
}
// A ridge as a wobbling path across `w`, closed at the bottom.
function ridge(w, y, amp, step, bottom) {
  let d = `M0 ${f(bottom)}L0 ${f(y)}`;
  let prev = y;
  for (let x = step; x <= w + step; x += step) {
    const ny = y + (rnd() - 0.5) * amp * 2;
    d += `Q${f(x - step / 2)} ${f((prev + ny) / 2 - amp * 0.7)} ${f(x)} ${f(ny)}`;
    prev = ny;
  }
  return d + `L${w} ${f(bottom)}Z`;
}
const scallop = (x1, x2, y, r, down = true) => {
  let d = `M${x1} ${y}`;
  for (let x = x1; x < x2 - 0.1; x += r * 2) d += `a${r} ${r} 0 0 ${down ? 0 : 1} ${f(Math.min(r * 2, x2 - x))} 0`;
  return d;
};

/* ───────── hills + forest: full-bleed, bottom anchored ───────── */
{
  const W = 2400, H = 760;
  seed = 11;
  const layers = [
    { y: 420, amp: 46, fill: "#3b6a92", rim: "#6f9dc0", pines: [0.0, "#2f5a7e", 70, 34], dens: 16 },
    { y: 500, amp: 40, fill: "#2c5882", rim: "#5584ad", pines: [0.0, "#244b6e", 96, 42], dens: 13 },
    { y: 590, amp: 34, fill: "#214868", rim: "#436f93", pines: [0.0, "#183a56", 130, 54], dens: 9 },
  ];
  let body = `<defs>${shadow("s", -5, 9, 0.5)}</defs>`;
  for (const L of layers) {
    const path = ridge(W, L.y, L.amp, 160, H);
    const pines = [];
    for (let i = 0; i < L.dens; i++) {
      const x = ((i + rnd() * 0.8) / L.dens) * W;
      const hh = L.pines[2] * (0.7 + rnd() * 0.7);
      pines.push(pine(x, L.y + 14 + rnd() * 18, hh, L.pines[3] * (0.8 + rnd() * 0.5)));
    }
    body += `<g filter="url(#s)"><path d="${path}" fill="${L.rim}" transform="translate(0 -5)"/><path d="${path}" fill="${L.fill}"/><path d="${pines.join("")}" fill="${L.pines[1]}"/></g>`;
  }
  // distant village lights: small warm windows, the only glow in the hills
  for (let i = 0; i < 9; i++) body += `<rect x="${f(180 + rnd() * 2000)}" y="${f(540 + rnd() * 50)}" width="6" height="8" fill="#f6c964" opacity=".85"/>`;
  writeFileSync("public/world/hills.svg", flat(svg(W, H, body, `preserveAspectRatio="xMidYMax slice"`)));
}

/* ───────── foreground snow: full-bleed, drawn in front ───────── */
{
  const W = 2400, H = 300;
  let body = `<defs>${shadow("s", -6, 8, 0.4)}<linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b4cde4"/><stop offset="1" stop-color="#7499bd"/></linearGradient></defs>`;
  seed = 5;
  const drift = ridge(W, 120, 22, 220, H);
  const drift2 = ridge(W, 200, 18, 180, H);
  body += `<g filter="url(#s)"><path d="${drift}" fill="url(#g)"/></g><path d="${drift2}" fill="#9ab8d6"/>`;
  writeFileSync("public/world/snow.svg", flat(svg(W, H, body, `preserveAspectRatio="xMidYMax slice"`)));
}

/* ───────── the post office: front elevation, 1000 × 900 ───────── */
{
  const cran = "#962739", cranD = "#6e1621", cranL = "#b64053", wall = "#ead8ae", line = "#d8c28f", wood = "#6b3f2a", woodL = "#8a5a3d", brass = "#cf9d3d", brassL = "#f0c766";
  let b = `<defs>
${lift("l", 6, 4, 0.4)}${lift("l2", 3, 2, 0.4)}
<radialGradient id="glow" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#ffdf94" stop-opacity=".95"/><stop offset="1" stop-color="#ffdf94" stop-opacity="0"/></radialGradient>
<linearGradient id="win" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe3a0"/><stop offset="1" stop-color="#f0a843"/></linearGradient>
<linearGradient id="snow" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f4f8fc"/><stop offset="1" stop-color="#cddcea"/></linearGradient>
<pattern id="shingle" width="26" height="22" patternUnits="userSpaceOnUse"><path d="M0 11a13 11 0 0 0 26 0M-13 0a13 11 0 0 0 26 0M13 0a13 11 0 0 0 26 0" fill="none" stroke="${cranD}" stroke-opacity=".55" stroke-width="2"/></pattern>
<style>
.tw1{animation:tw 3.6s ease-in-out infinite}.tw2{animation:tw 3.6s ease-in-out -1.8s infinite}
.sm{animation:smoke 7s ease-out infinite;transform-box:fill-box;transform-origin:50% 100%}.sm.b{animation-delay:-2.4s}.sm.c{animation-delay:-4.8s}
@keyframes tw{50%{opacity:.45}}
@keyframes smoke{0%{transform:translate(0,0) scale(.5);opacity:0}15%{opacity:.7}100%{transform:translate(26px,-90px) scale(1.5);opacity:0}}
@media (prefers-reduced-motion:reduce){.tw1,.tw2,.sm{animation:none}.sm{opacity:0}}
</style></defs>`;
  // smoke behind the chimney
  b += `<g fill="#cfe0f0">${["", "b", "c"].map((c) => `<circle class="sm ${c}" cx="778" cy="112" r="18" opacity="0"/>`).join("")}</g>`;
  // body
  b += `<g filter="url(#l)"><rect x="120" y="300" width="760" height="500" fill="${wall}"/></g>`;
  for (let y = 320; y < 800; y += 22) b += `<path d="M120 ${y}H880" stroke="${line}" stroke-width="2"/>`;
  b += `<rect x="120" y="300" width="22" height="500" fill="${woodL}"/><rect x="858" y="300" width="22" height="500" fill="${woodL}"/>`;
  // lower wainscot band in pine
  b += `<rect x="142" y="740" width="716" height="60" fill="#255347"/><path d="M142 740H858" stroke="#3a7160" stroke-width="3"/>`;
  for (let x = 170; x < 840; x += 70) b += `<rect x="${x}" y="752" width="46" height="36" fill="none" stroke="#3a7160" stroke-width="2"/>`;
  // chimney
  b += `<g filter="url(#l2)"><rect x="738" y="120" width="76" height="140" fill="#a4442f"/><rect x="728" y="106" width="96" height="22" fill="#7f3224"/><path d="M728 106h96l-6 -12h-84z" fill="url(#snow)"/></g>`;
  for (let r = 0; r < 5; r++) b += `<path d="M738 ${136 + r * 26}h76" stroke="#7f3224" stroke-width="2"/>`;
  // roof: two slopes forming a gable, shingled, snow on top
  b += `<g filter="url(#l)"><path d="M40 330L500 40L960 330Z" fill="${cran}"/></g><path d="M40 330L500 40L960 330Z" fill="url(#shingle)"/>`;
  b += `<path d="M40 330L500 40L960 330L930 330L500 62L70 330Z" fill="${cranL}" opacity=".5"/>`;
  b += `<path d="M268 190L500 42L732 190L700 190L500 70L300 190Z" fill="url(#snow)" opacity="0"/>`;
  // snow along the ridge and eaves, scalloped
  b += `<path d="M452 70L500 40L548 70Q530 86 500 80Q470 86 452 70Z" fill="url(#snow)"/>`;
  b += `<path d="M40 330L84 304Q96 318 120 312Q140 322 160 308L200 280Q205 292 224 288L40 330Z" fill="url(#snow)" opacity="0"/>`;
  // eave board with scalloped valance (the brand's drape)
  b += `<rect x="28" y="326" width="944" height="22" fill="${cranD}"/><path d="${scallop(28, 972, 348, 15)}" fill="${cranD}" stroke="none"/>`;
  b += `<path d="M28 348h944" stroke="${cranD}" stroke-width="2"/>`;
  for (let x = 28; x < 972; x += 30) b += `<path d="M${x} 348a15 15 0 0 0 30 0Z" fill="${cran}"/>`;
  b += `<rect x="28" y="326" width="944" height="6" fill="${brassL}" opacity=".9"/>`;
  // title board in the gable: HTML sets the type on top of it
  b += `<g filter="url(#l)"><rect x="262" y="150" width="476" height="150" rx="6" fill="#17294a"/></g><rect x="274" y="162" width="452" height="126" rx="3" fill="none" stroke="${brass}" stroke-width="4"/>`;
  b += `<circle cx="276" cy="164" r="5" fill="${brassL}"/><circle cx="724" cy="164" r="5" fill="${brassL}"/><circle cx="276" cy="286" r="5" fill="${brassL}"/><circle cx="724" cy="286" r="5" fill="${brassL}"/>`;
  // string lights across the eave
  const lights = [];
  for (let i = 0; i <= 18; i++) {
    const x = 70 + i * 49, y = 372 + Math.sin((i / 18) * Math.PI * 4) * 0 + 14 * Math.sin((i % 6) / 6 * Math.PI);
    lights.push({ x, y, c: ["#ff7b6b", "#ffd36b", "#8bd6a7", "#fff1c9"][i % 4], t: i % 2 ? "tw1" : "tw2" });
  }
  b += `<path d="M62 360Q${lights.map((l) => `${l.x} ${l.y - 4}`).join(" ")}" stroke="#1a1a1a" stroke-width="2" fill="none" opacity=".6"/>`;
  for (const l of lights) b += `<g class="${l.t}"><circle cx="${l.x}" cy="${l.y + 6}" r="15" fill="${l.c}" opacity=".28"/><ellipse cx="${l.x}" cy="${l.y + 6}" rx="5" ry="7" fill="${l.c}"/></g>`;
  // three upper windows, each with an arched head, warm light and a deep sill
  const wins = [250, 500, 750];
  for (const cx of wins) {
    b += `<circle cx="${cx}" cy="470" r="130" fill="url(#glow)" opacity=".45"/>`;
    b += `<g filter="url(#l2)"><path d="M${cx - 92} 580V420a92 92 0 0 1 184 0V580Z" fill="${wood}"/></g>`;
    b += `<path d="M${cx - 80} 570V420a80 80 0 0 1 160 0V570Z" fill="url(#win)"/>`;
    b += `<g filter="url(#l2)"><rect x="${cx - 110}" y="570" width="220" height="24" rx="3" fill="${woodL}"/><rect x="${cx - 104}" y="594" width="208" height="8" fill="${wood}"/></g>`;
  }
  // shop windows downstairs with parcels and little trees
  for (const cx of [250, 750]) {
    b += `<g filter="url(#l2)"><rect x="${cx - 104}" y="628" width="208" height="104" fill="${wood}"/></g><rect x="${cx - 92}" y="640" width="184" height="82" fill="url(#win)"/>`;
    b += `<path d="${scallop(cx - 92, cx + 92, 640, 11)}" fill="${cran}"/><path d="M${cx - 92} 640h184v6h-184z" fill="${cran}"/>`;
    const px = cx === 250 ? [-70, -22, 28] : [-60, -6, 40];
    const cols = [["#255347", "#e3a93a"], ["#962739", "#f6ecd2"], ["#e3a93a", "#962739"]];
    px.forEach((o, i) => {
      const w = 36 + (i % 2) * 8, h = 28 + (i % 2) * 10;
      b += `<rect x="${cx + o}" y="${722 - h}" width="${w}" height="${h}" fill="${cols[i][0]}"/><rect x="${cx + o + w / 2 - 3}" y="${722 - h}" width="6" height="${h}" fill="${cols[i][1]}"/><path d="M${cx + o + w / 2} ${722 - h}q-12 -14 -2 -14 6 0 2 14q4 -14 12 -12 8 4 -12 12" fill="${cols[i][1]}"/>`;
    });
    b += `<path d="M${cx - 104} 740h208" stroke="${woodL}" stroke-width="8"/>`;
  }
  // the door with its brass mail slot, lanterns either side
  b += `<g filter="url(#l)"><path d="M424 800V690a76 76 0 0 1 152 0V800Z" fill="${wood}"/></g><path d="M436 800V692a64 64 0 0 1 128 0V800Z" fill="#7c1d30"/>`;
  b += `<path d="M500 628V800M436 720H564" stroke="#5e1424" stroke-width="3"/>`;
  b += `<circle cx="540" cy="756" r="7" fill="${brassL}"/>`;
  b += `<rect x="440" y="688" width="120" height="40" rx="4" fill="${brass}"/><rect x="447" y="696" width="106" height="24" rx="2" fill="#2a1208"/><path d="M447 696h106" stroke="#000" stroke-opacity=".45" stroke-width="5"/><rect x="440" y="688" width="120" height="6" fill="${brassL}"/>`;
  for (const lx of [392, 608]) b += `<circle cx="${lx}" cy="690" r="46" fill="url(#glow)" opacity=".7"/><g filter="url(#l2)"><rect x="${lx - 9}" y="672" width="18" height="30" rx="3" fill="#ffd678"/><path d="M${lx - 12} 672h24l-4 -10h-16z M${lx - 12} 702h24v6h-24z" fill="#3a2619"/></g>`;
  // door steps and drifted snow along the base
  b += `<rect x="410" y="796" width="180" height="14" fill="#cdd9e5"/><rect x="396" y="808" width="208" height="14" fill="#dbe6f0"/>`;
  b += `<g filter="url(#l)"><path d="M-40 900C0 860 40 826 110 806Q200 776 300 790Q360 780 400 796H600Q640 780 700 790Q800 776 890 806C960 826 1000 860 1040 900Z" fill="url(#snow)"/></g>`;
  // lamp post (left) and a stack of parcels (right) to place the building in a street
  b += `<g filter="url(#l2)"><rect x="44" y="560" width="9" height="260" fill="#26364a"/><path d="M30 560h37l-6 -16h-25z" fill="#26364a"/><rect x="36" y="520" width="24" height="34" rx="4" fill="#ffd678"/><path d="M32 520h32l-6 -12h-20z" fill="#26364a"/></g><circle cx="48" cy="540" r="64" fill="url(#glow)" opacity=".55"/>`;
  b += `<g filter="url(#l2)"><rect x="906" y="760" width="62" height="44" fill="#255347"/><rect x="934" y="760" width="8" height="44" fill="#e3a93a"/><rect x="920" y="726" width="46" height="36" fill="#962739"/><rect x="940" y="726" width="7" height="36" fill="#f6ecd2"/><path d="M906 760h62" stroke="#173a30" stroke-width="2"/></g>`;
  writeFileSync("public/world/post.svg", flat(svg(1000, 900, b)));
}

/* ───────── the sorting room: wall, pigeonholes, window, lights; 1600 × 760 ───────── */
{
  const W = 1600, H = 760;
  seed = 3;
  let b = `<defs>${lift("l", 5, 3, 0.4)}
<linearGradient id="wall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#182942"/><stop offset="1" stop-color="#27415f"/></linearGradient>
<radialGradient id="lamp" cx=".5" cy=".42" r=".6"><stop offset="0" stop-color="#ffd98a" stop-opacity=".30"/><stop offset="1" stop-color="#ffd98a" stop-opacity="0"/></radialGradient>
<radialGradient id="glow" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#ffdf94" stop-opacity=".9"/><stop offset="1" stop-color="#ffdf94" stop-opacity="0"/></radialGradient>
<style>.tw1{animation:tw 3.6s ease-in-out infinite}.tw2{animation:tw 3.6s ease-in-out -1.8s infinite}@keyframes tw{50%{opacity:.45}}
@media (prefers-reduced-motion:reduce){.tw1,.tw2{animation:none}}</style></defs>`;
  b += `<rect width="${W}" height="${H}" fill="url(#wall)"/>`;
  // faint lattice paper
  for (let x = -H; x < W + H; x += 96) b += `<path d="M${x} 0L${x + H} ${H}M${x + H} 0L${x} ${H}" stroke="#2e4a6c" stroke-opacity=".5" stroke-width="2"/>`;
  for (let x = 48; x < W; x += 96) for (let y = 48; y < H; y += 96) b += `<circle cx="${x}" cy="${y}" r="3.5" fill="#3a5a80" opacity=".55"/>`;
  // the sorting frame: a wall of pigeonholes with envelopes tucked in
  const cols = 14, rows = 4, cw = 78, ch = 62, ox = (W - cols * cw) / 2, oy = 96;
  b += `<g filter="url(#l)"><rect x="${ox - 14}" y="${oy - 14}" width="${cols * cw + 28}" height="${rows * ch + 28}" rx="6" fill="#5a3827"/></g>`;
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++) {
      const x = ox + c * cw, y = oy + r * ch;
      b += `<rect x="${x + 4}" y="${y + 4}" width="${cw - 8}" height="${ch - 8}" fill="#1a1722"/><rect x="${x + 4}" y="${y + 4}" width="${cw - 8}" height="9" fill="#000" opacity=".35"/>`;
      if (rnd() < 0.55) {
        const k = rnd(), col = k < 0.5 ? "#e9dcb8" : k < 0.75 ? "#d9a49f" : "#b9cdb9";
        const hh = 20 + rnd() * 16;
        b += `<rect x="${x + 9 + rnd() * 8}" y="${y + ch - 4 - hh}" width="${cw - 28}" height="${hh}" fill="${col}" transform="rotate(${f(-3 + rnd() * 6)} ${x + cw / 2} ${y + ch})"/>`;
      }
    }
  b += `<path d="M${ox - 14} ${oy + rows * ch + 14}h${cols * cw + 28}" stroke="#7b4f36" stroke-width="6"/>`;
  b += `<rect width="${W}" height="${H}" fill="url(#lamp)"/>`;
  // garland of lights across the top
  b += `<path d="M0 30Q400 90 800 36T1600 30" stroke="#101a2a" stroke-width="3" fill="none"/>`;
  for (let i = 0; i < 26; i++) {
    const x = 20 + i * 63, t = x / W, y = 30 + 54 * Math.sin(Math.PI * ((t * 2) % 1)) * 0.9 + 6;
    const c = ["#ff7b6b", "#ffd36b", "#8bd6a7", "#fff1c9"][i % 4];
    b += `<g class="${i % 2 ? "tw1" : "tw2"}"><circle cx="${f(x)}" cy="${f(y + 8)}" r="16" fill="${c}" opacity=".25"/><ellipse cx="${f(x)}" cy="${f(y + 8)}" rx="5" ry="7" fill="${c}"/></g>`;
  }
  // an arched window onto the night, left
  b += `<g filter="url(#l)"><path d="M52 400V190a92 92 0 0 1 184 0V400Z" fill="#6b3f2a"/></g><path d="M64 392V192a80 80 0 0 1 160 0V392Z" fill="#0e1f3b"/>`;
  b += `<path d="M64 330Q120 300 190 322T224 316V392H64Z" fill="#2a4a6e"/><path d="M64 360Q140 340 224 358V392H64Z" fill="#dbe6f0"/>`;
  b += `<path d="M144 112V392M64 252H224" stroke="#6b3f2a" stroke-width="7"/>`;
  b += `<circle cx="188" cy="214" r="15" fill="#f6ecd2"/><circle cx="196" cy="208" r="13" fill="#0e1f3b"/>`;
  for (let i = 0; i < 12; i++) b += `<circle cx="${f(76 + rnd() * 136)}" cy="${f(130 + rnd() * 200)}" r="${f(1.2 + rnd() * 1.6)}" fill="#fff" opacity=".8"/>`;
  b += `<rect x="40" y="398" width="208" height="16" rx="3" fill="#8a5a3d"/>`;
  // shelves with parcels, right
  b += `<g filter="url(#l)"><rect x="1360" y="400" width="200" height="14" rx="2" fill="#8a5a3d"/></g>`;
  const pc = [["#255347", "#e3a93a"], ["#962739", "#f6ecd2"], ["#e3a93a", "#962739"], ["#d9c9a3", "#255347"]];
  [[1372, 54, 40], [1432, 40, 56], [1478, 62, 34], [1368, 40, 30]].forEach(([x, w, h], i) => {
    const y = i === 3 ? 400 - 40 - 30 : 400 - h, c = pc[i];
    const yy = i === 3 ? 400 - h - 40 : y;
    b += `<g filter="url(#l)"><rect x="${x}" y="${yy}" width="${w}" height="${h}" fill="${c[0]}"/></g><rect x="${x + w / 2 - 3}" y="${yy}" width="6" height="${h}" fill="${c[1]}"/>`;
  });
  // a clock above the frame
  b += `<g filter="url(#l)"><circle cx="1480" cy="268" r="0"/></g>`;
  writeFileSync("public/world/room.svg", svg(W, H, b, `preserveAspectRatio="xMidYMin slice"`));
}
console.log("world art written");
