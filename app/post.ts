import {
  dedication,
  adventure,
  puzzle,
  type Adventure,
} from "../lib/adventure";
import { look, mark, art, tokens } from "../lib/keepsake";
import { paper } from "./paper";

// Both the sandboxed preview and the download use this same document.
// All generated text goes through text(), never into JS, URLs or styles.
// The theme only ever contributes authored constants (colours, line art).
const text = (s: string) =>
  s
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");

export function postDocument(
  raw: Adventure,
  nonce: string,
  message = "",
  prop = "",
) {
  if (!/^[a-f0-9-]{32,36}$/i.test(nonce)) throw Error("Invalid nonce");
  const a = adventure.parse(raw);
  const draw = a.mode === "mosaic";
  const personal = dedication.parse(message);
  const theme = look(a);
  const words = personal
    ? personal
        .split(/\s+/)
        .map((w) => "<span>" + text(w) + "</span>")
        .join(" ")
    : "";
  const start = draw
    ? "Choose a place. Use the secret word in a tiny picture. A few marks can stand for a whole scene. Draw with your finger, or describe it aloud."
    : "Choose a place. Answer with one sentence using the secret word. Say or write it, then pass the turn or play both parts.";
  const end = draw
    ? "Change your picture to answer the question. Add a gold star in each new square, or describe the change."
    : "Continue with one sentence starting with the last word of the first line. Work the twist into your ending.";
  const { letters, code } = puzzle(a.word);
  const clue = prop
    ? '<p class="clue"><b>Imagine a prop</b> · ' +
      text(prop) +
      ". Work it into either path. No supplies needed.</p>"
    : "";
  const title = text(a.title),
    secret = text(a.word.toUpperCase());
  const keyButtons =
    '<div class="tiles" role="group" aria-label="Key. Choose a letter to add it to the word">' +
    letters
      .map(
        (l, i) =>
          '<button type="button" class="tile" data-l="' +
          l +
          '"><small>' +
          (i + 1) +
          '</small><span class="sr"> is </span>' +
          l +
          "</button>",
      )
      .join("") +
    "</div>";
  const keyPaper =
    '<div class="tiles">' +
    letters
      .map((l, i) => "<span><small>" + (i + 1) + "</small>" + l + "</span>")
      .join("") +
    "</div>";
  const cipher = '<p class="cipher">' + code.join(" · ") + "</p>";
  const slots =
    '<div class="slots" aria-hidden="true">' +
    code
      .map((n) => '<span class="slot"><small>' + n + "</small><b></b></span>")
      .join("") +
    '</div><p class="sr">Code: ' +
    code.join(", ") +
    "</p>";
  const paths = ["left", "right"] as const;
  // A letter opens like an envelope: flap, wax seal, then the sheet.
  const open = (n: number) =>
    '<div class="flap" aria-hidden="true"></div><div class="front" aria-hidden="true"><b class="wax">' +
    mark(theme.motif, 30) +
    "<em>" +
    n +
    "</em></b></div>";
  const watermark = mark(theme.motif, 76, "big");
  const field =
    '<svg class="field" aria-hidden="true" focusable="false"><defs><pattern id="pt" width="120" height="120" patternUnits="userSpaceOnUse" patternTransform="rotate(' +
    theme.turn * 3 +
    ')"><g transform="translate(10 10)">' +
    art[theme.motif] +
    '</g><g transform="translate(72 70) scale(.62)">' +
    art[theme.motif] +
    '</g></pattern></defs><rect width="100%" height="100%" fill="url(#pt)"/></svg>';
  return `<!doctype html><html lang="en"><head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'nonce-${nonce}'; script-src 'nonce-${nonce}'; base-uri 'none'; form-action 'none'; connect-src 'none'">
<meta name="referrer" content="no-referrer"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${title} · North Pole</title><style nonce="${nonce}">${paper}:root{${tokens(theme.palette)};--turn:${theme.turn}deg}</style></head>
<body class="face-${theme.face}">${field}<div class="giant" aria-hidden="true">${mark(theme.motif, 400)}</div><main>
<header><strong>North Pole · gift post</strong><ol class="steps" aria-label="Envelopes"><li data-on="1" aria-current="step">1</li><li>2</li><li>3</li></ol></header>
<section id="play">
<div class="letter" id="one">${open(1)}<div class="sheet">${watermark}
<small>Envelope 1 of 3 · The code</small><h1 tabindex="-1">${title}</h1>
<p>Each number stands for a letter. Use the key to spell the secret word.</p>
${slots}${keyButtons}
<label for="guess">Secret word</label>
<div class="entry"><input id="guess" maxlength="16" required autocomplete="off" autocapitalize="characters" spellcheck="false" aria-describedby="hint"><button type="button" id="back" aria-label="Delete the last letter">⌫</button><button id="decode">Open 2</button></div>
<p id="hint" role="status"></p>
<button class="link" id="help">Give me a hint</button></div></div>
<div class="letter quick" id="two" hidden>${open(2)}<div class="sheet">${watermark}
<small>Envelope 2 of 3 · A fork in the road</small><h1 tabindex="-1">${draw ? "A tiny picture" : "Pass the page"}</h1>
<p>Take the word <b>${secret}</b> with you. ${start}</p>${clue}
<div class="routes">${paths.map((path, i) => '<button class="route" aria-pressed="false"><i class="pm">' + mark(theme.motif, 30) + "</i><b>" + String.fromCharCode(65 + i) + " · " + text(a[path].place) + "</b><span>" + text(a[path].mystery) + "</span></button>").join("")}</div>
<div id="answer" hidden><div id="artHome">${draw ? '<div id="art"><p id="ink"></p><div id="board" role="group" aria-label="Eight by six stamp grid"></div><div class="tools"><button type="button" id="mirror" aria-pressed="false">Mirror</button><button type="button" id="wipe">Clear</button></div></div>' : ""}</div><label for="idea">${draw ? "Or describe the picture" : "Your opening line"} · optional, stays here</label><textarea id="idea" rows="2" maxlength="180" placeholder="You can also play aloud." autocomplete="off"></textarea>
<button id="finish">Open 3 · Read the twist</button></div></div></div>
<div class="letter quick" id="three" hidden>${open(3)}<div class="sheet">${watermark}
<small>Envelope 3 of 3 · The twist</small>
<h1 tabindex="-1" id="place"></h1>
<blockquote id="thought"></blockquote><p id="twist"></p>
<p>${end}</p><div id="artEnd"></div>${draw ? "" : '<label for="last" id="cue">Your final line · optional</label><textarea id="last" rows="2" maxlength="180" autocomplete="off"></textarea>'}
<button type="button" class="lastbtn" id="lastbtn" aria-expanded="false" aria-controls="noteBox">${mark(theme.motif, 30)}<span>Open the last envelope</span></button>
<div class="note" id="noteBox" hidden><small>${personal ? "A note for you" : "One more thing"}</small>${personal ? '<p class="words" id="noteText" data-note="' + text(personal) + '">' + words + "</p>" : ""}<p class="invite" id="invite">${text(a.invitation)}</p></div>
<div class="acts"><button type="button" class="ghost" id="again">Play the other path</button><button type="button" class="ghost" id="keep">Keep this page</button></div></div></div>
</section>
<article id="proof" hidden>
<div class="crest" aria-hidden="true">${mark(theme.motif, 56)}</div>
<p class="screen">Paper edition · Cut along the dotted lines, fold each letter and keep the key aside.</p>
<section><small>01 · North Pole · The code</small><h1>${title}</h1><p>Match each number to a letter. Solve the word before opening 02.</p>${keyPaper}${cipher}<p>Secret word &nbsp; ____________________</p></section>
<section><small>02 · Pick a path</small><p>${start} Keep your answer for 03.</p>${clue}
${paths.map((path, i) => "<p><b>" + String.fromCharCode(65 + i) + " · " + text(a[path].place) + "</b> &nbsp;" + text(a[path].mystery) + "</p>").join("")}${draw ? '<div class="squares">' + "<i></i>".repeat(48) + "</div>" : "<p>First line &nbsp; ______________________________________________</p>"}</section>
<section><small>03 · The twist</small><p>Read your path. ${end}</p>
${paths.map((path, i) => "<p><b>" + String.fromCharCode(65 + i) + '</b> &nbsp;<span id="turn' + i + '">' + text(a[path].twist) + "</span></p>").join("")}
<p class="invite">${text(a.invitation)}</p>${personal ? '<p class="invite">' + text(personal) + "</p>" : "<p>With love, &nbsp; ____________________</p>"}</section>
<footer>Cut here · Keep the answer separate &nbsp; <b id="solution">${secret}</b></footer>
</article>
<div id="card" aria-hidden="true"><div class="crest big">${mark(theme.motif, 64)}</div><small>${title} · North Pole</small><div id="cardBody"></div></div>
<nav aria-label="Story"><button class="link" id="reset">Restart</button><button class="link" id="review">Paper edition</button><button class="link" id="print">Print / PDF</button></nav>
</main>
<script nonce="${nonce}">
"use strict";
const get = id => document.getElementById(id);
const routes = [...document.querySelectorAll(".route")];
const secret = get("solution").textContent;
const dots = [...document.querySelectorAll(".steps li")];
const slots = [...document.querySelectorAll(".slot b")];
const calm = () => matchMedia("(prefers-reduced-motion:reduce)").matches;
let choice = -1;
function focusTop(el){el.focus({preventScroll:true});window.scrollTo(0,0)}
function openPage(id){
 const pages = ["one","two","three"];
 pages.forEach((page,i) => {
  get(page).hidden = page !== id;
  if (page === id) dots.forEach((d,j) => {
   d.dataset.on = j <= i ? "1" : "";
   if (j === i) d.setAttribute("aria-current","step"); else d.removeAttribute("aria-current");
  });
 });
 focusTop(get(id).querySelector("h1"));
}
function fill(){
 const v = get("guess").value.trim().toUpperCase();
 slots.forEach((s,i) => { s.textContent = v[i] || "" });
 const done = v === secret;
 get("one").classList.toggle("solved", done);
 if (done) get("hint").textContent = "The seal gives way. Open the second envelope.";
 else if (get("hint").textContent.startsWith("The seal gives")) get("hint").textContent = "";
}
get("guess").oninput = fill;
get("guess").onkeydown = e => { if (e.key === "Enter") get("decode").click() };
document.querySelectorAll(".tile").forEach(t => t.onclick = () => {
 const g = get("guess");
 if (g.value.trim().length < secret.length) { g.value = g.value.trim() + t.dataset.l; fill(); }
});
get("back").onclick = () => { const g = get("guess"); g.value = g.value.trim().slice(0,-1); fill(); };
get("decode").onclick = () => {
 if (get("guess").value.trim().toUpperCase() !== secret) {
  get("hint").textContent = "That seal is still shut. Check each number against the letters above.";
  get("guess").focus(); get("guess").select(); return;
 }
 openPage("two");
};
get("help").onclick = () => { get("hint").textContent = "Start with " + secret[0] + ". The word has " + secret.length + " letters. A repeated number means a repeated letter." };
const board = get("board");
let mirror = false, mode = null;
const stage = () => get("three").hidden ? "pine" : "gold";
function paint(b, ink){
 b.dataset.ink = ink;
 b.textContent = ink === "gold" ? "★" : "";
 b.setAttribute("aria-label", b.dataset.square + " " + (ink || "empty"));
 b.setAttribute("aria-pressed", String(!!ink));
}
function apply(i, ink){
 const cells = board.children;
 if (cells[i]) paint(cells[i], ink);
 const twin = Math.floor(i / 8) * 8 + 7 - i % 8;
 if (mirror && cells[twin]) paint(cells[twin], ink);
}
if (board) {
 for (let i = 0; i < 48; i++) {
  const b = document.createElement("button");
  board.append(b); b.type = "button";
  b.dataset.square = "Row " + (1 + Math.floor(i / 8)) + ", column " + (1 + i % 8);
  paint(b, ""); b.tabIndex = i === 0 ? 0 : -1;
  b.onfocus = () => { for (const cell of board.children) cell.tabIndex = cell === b ? 0 : -1 };
  b.onclick = e => { if (e.detail === 0) apply(i, b.dataset.ink ? "" : stage()) };
  b.onkeydown = e => {
   const step = {ArrowRight:1,ArrowLeft:-1,ArrowUp:-8,ArrowDown:8}[e.key];
   if (step) { e.preventDefault(); board.children[i + step]?.focus() }
  };
 }
 board.addEventListener("pointerdown", e => {
  const b = e.target.closest("button"); if (!b) return;
  e.preventDefault();
  mode = b.dataset.ink ? "" : stage();
  apply([...board.children].indexOf(b), mode);
  b.focus({preventScroll:true});
 });
 board.addEventListener("pointermove", e => {
  if (mode === null) return;
  const el = document.elementFromPoint(e.clientX, e.clientY);
  const b = el && el.closest && el.closest("#board button");
  if (b) apply([...board.children].indexOf(b), mode);
 });
 const stop = () => { mode = null };
 for (const ev of ["pointerup","pointercancel","lostpointercapture"]) board.addEventListener(ev, stop);
 get("mirror").onclick = () => { mirror = !mirror; get("mirror").setAttribute("aria-pressed", String(mirror)) };
 get("wipe").onclick = () => { for (const b of board.children) if (stage() === "gold" ? b.dataset.ink === "gold" : true) paint(b, "") };
}
function select(i){
 if (choice !== i) {
  get("idea").value = "";
  if (board) {
   get("artHome").append(get("art"));
   get("ink").textContent = "Drag across squares to draw in ink. Touch a filled square to erase it. Or use arrows and Space.";
   for (const b of board.children) paint(b, "");
  } else get("last").value = "";
 }
 choice = i;
 routes.forEach((b,j) => b.setAttribute("aria-pressed", String(i === j)));
 get("answer").hidden = i < 0;
}
routes.forEach((b,i) => b.onclick = () => { select(i); get("answer").scrollIntoView({block:"nearest"}) });
function closeNote(){ get("noteBox").hidden = true; get("lastbtn").setAttribute("aria-expanded","false") }
get("finish").onclick = () => {
 if (choice < 0) return;
 const line = get("idea").value.trim();
 get("place").textContent = routes[choice].querySelector("b").textContent.slice(4);
 get("thought").textContent = line || routes[choice].querySelector("span").textContent;
 get("twist").textContent = get("turn" + choice).textContent;
 closeNote();
 if (board) { get("artEnd").append(get("art")); get("ink").textContent = "Your new marks are gold stars. Touch a filled square to clear it." }
 else {
  const words = line.match(/[\\p{L}\\p{N}’'-]+/gu);
  get("cue").textContent = words ? "Begin with “" + words.at(-1) + "”" : "Your final line · optional";
 }
 openPage("three");
};
get("lastbtn").onclick = () => {
 get("noteBox").hidden = false; get("lastbtn").setAttribute("aria-expanded","true");
 get("noteBox").scrollIntoView({block:"nearest", behavior: calm() ? "auto" : "smooth"});
 get("noteBox").setAttribute("tabindex","-1"); get("noteBox").focus({preventScroll:true});
};
get("again").onclick = () => { closeNote(); select(1 - choice); openPage("two") };
get("keep").onclick = () => {
 const body = get("cardBody"); body.textContent = "";
 const add = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; e.textContent = txt; body.append(e); return e };
 add("h2", "", get("place").textContent);
 if (board) {
  const grid = document.createElement("div"); grid.className = "squares";
  for (const b of board.children) { const i = document.createElement("i"); i.dataset.k = b.dataset.ink || ""; grid.append(i) }
  body.append(grid);
  if (get("idea").value.trim()) add("p", "line", get("idea").value.trim());
 } else {
  const first = get("idea").value.trim(), last = get("last").value.trim();
  if (first || last) add("p", "line", (first + " " + last).trim());
 }
 add("p", "twist", get("twist").textContent);
 const note = get("noteText");
 add("p", "from", (note ? note.dataset.note + " · " : "") + get("invite").textContent);
 document.body.classList.add("keeping"); window.print();
};
addEventListener("afterprint", () => document.body.classList.remove("keeping"));
function review(on){
 get("play").hidden = on;
 get("proof").hidden = !on;
 get("review").textContent = on ? "Back to game" : "Paper edition";
 if (on) { get("proof").tabIndex = -1; focusTop(get("proof")) }
 else focusTop(document.querySelector(".letter:not([hidden]) h1"));
}
get("review").onclick = () => review(get("proof").hidden);
get("reset").onclick = () => {
 select(-1); get("idea").value = ""; get("guess").value = ""; fill(); get("hint").textContent = "";
 get("thought").textContent = ""; get("twist").textContent = ""; get("place").textContent = "";
 closeNote(); review(false); openPage("one");
};
get("print").onclick = () => window.print();
addEventListener("keydown", e => { if (e.key === "Escape" && parent !== window) parent.postMessage("north-pole:close", "*") });
</script></body></html>`;
}
