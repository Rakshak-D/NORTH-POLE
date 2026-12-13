import {
  dedication,
  adventure,
  puzzle,
  type Adventure,
} from "../lib/adventure";
import { paper } from "./paper";

// Both the sandboxed preview and the download use this same document.
// All generated text goes through text(), never into JS, URLs or styles.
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
  const note = personal
    ? "<aside><small>A note for you</small><p>" +
      text(personal) +
      "</p></aside>"
    : "";
  const start = draw
    ? "Choose a place. Use the secret word in a tiny picture. A few marks can stand for a whole scene. Fill squares or describe it aloud."
    : "Choose a place. Answer with one sentence using the secret word. Say or write it, then pass the turn or play both parts.";
  const end = draw
    ? "Change your picture to answer the question. Add a star in each new square or describe the change."
    : "Continue with one sentence starting with the last word of the first line. Work the twist into your ending.";
  const { letters, code } = puzzle(a.word);
  const clue = prop
    ? '<p class="clue"><b>Imagine a prop</b> · ' +
      text(prop) +
      ". Work it into either path. No supplies needed.</p>"
    : "";
  const title = text(a.title),
    secret = text(a.word.toUpperCase());
  const key =
    '<div class="tiles">' +
    letters
      .map((l, i) => "<span><small>" + (i + 1) + "</small>" + l + "</span>")
      .join("") +
    "</div>";
  const cipher = '<p class="cipher">' + code.join(" · ") + "</p>";
  const paths = ["left", "right"] as const;
  const seal = (i: number) =>
    '<div class="seal" aria-hidden="true">' + i + "</div>";
  return `<!doctype html><html lang="en"><head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'nonce-${nonce}'; script-src 'nonce-${nonce}'; base-uri 'none'; form-action 'none'; connect-src 'none'">
<meta name="referrer" content="no-referrer"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title} · North Pole</title><style nonce="${nonce}">${paper}</style></head>
<body><main>
<header><strong>NORTH POLE</strong><span>Christmas story post</span></header>
<section id="play">
<div class="letter" id="one">${seal(1)}
<small>Envelope 1 of 3 · The code</small><h1 tabindex="-1">${title}</h1>
<p>Each number marks a letter. Read the postmarks in order to find the secret word.</p>
${key}${cipher}
<label for="guess">Secret word</label>
<div class="entry"><input id="guess" maxlength="16" required autocomplete="off" autocapitalize="characters" spellcheck="false" aria-describedby="hint"><button id="decode">Open 2</button></div>
<p id="hint" role="status"></p>
<button class="link" id="help">Give me a hint</button></div>
<div class="letter" id="two" hidden>${seal(2)}
<small>Envelope 2 of 3 · A fork in the road</small><h1 tabindex="-1">${draw ? "A tiny picture" : "Pass the page"}</h1>
<p>Take the word <b>${secret}</b> with you. ${start}</p>${clue}
${paths.map((path, i) => '<button class="route" aria-pressed="false"><b>' + String.fromCharCode(65 + i) + " · " + text(a[path].place) + "</b><span>" + text(a[path].mystery) + "</span></button>").join("")}
<div id="answer" hidden><div id="artHome">${draw ? '<div id="art"><p id="ink"></p><div id="board" role="group" aria-label="Eight by six stamp grid"></div></div>' : ""}</div><label for="idea">${draw ? "Or describe the picture" : "Your opening line"} · optional, stays here</label><textarea id="idea" rows="2" maxlength="180" placeholder="You can also play aloud." autocomplete="off"></textarea>
<button id="finish">Open 3 · Read the twist</button></div></div>
<div class="letter" id="three" hidden>${seal(3)}
<small>Envelope 3 of 3 · Your invitation</small>
<h1 tabindex="-1" id="place"></h1>
<blockquote id="thought"></blockquote><p id="twist"></p>
<p>${end}</p><div id="artEnd"></div>${draw ? "" : '<label for="last" id="cue">Your final line · optional</label><textarea id="last" rows="2" maxlength="180" autocomplete="off"></textarea>'}
<p class="invite">${text(a.invitation)}</p>${note}<button id="again">Play the other path</button></div>
</section>
<article id="proof" hidden>
<p class="screen">Paper edition · Cut along the dotted lines, fold each letter and keep the key aside.</p>
<section><small>01 · North Pole · The code</small><h2>${title}</h2><p>Match each number to a letter. Solve the word before opening 02.</p>${key}${cipher}<p>Secret word &nbsp; ____________________</p></section>
<section><small>02 · Pick a path</small><p>${start} Keep your answer for 03.</p>${clue}
${paths.map((path, i) => "<p><b>" + String.fromCharCode(65 + i) + " · " + text(a[path].place) + "</b> &nbsp;" + text(a[path].mystery) + "</p>").join("")}${draw ? '<div class="squares">' + "<i></i>".repeat(48) + "</div>" : "<p>First line &nbsp; ______________________________________________</p>"}</section>
<section><small>03 · The twist</small><p>Read your path. ${end}</p>
${paths.map((path, i) => "<p><b>" + String.fromCharCode(65 + i) + '</b> &nbsp;<span id="turn' + i + '">' + text(a[path].twist) + "</span></p>").join("")}
<p class="invite">${text(a.invitation)}</p>${note || "<p>With love, &nbsp; ____________________</p>"}</section>
<footer>Cut here · Keep the answer separate &nbsp; <b id="solution">${secret}</b></footer>
</article>
<nav aria-label="Story"><button class="link" id="reset">Restart</button><button class="link" id="review">Paper edition</button><button class="link" id="print">Print / PDF</button></nav>
</main>
<script nonce="${nonce}">
"use strict";
const get = id => document.getElementById(id);
const routes = [...document.querySelectorAll(".route")];
const secret = get("solution").textContent;
let choice = -1;
function focusTop(el){el.focus({preventScroll:true});window.scrollTo(0,0)}
function openPage(id){
 for(const page of ["one","two","three"])get(page).hidden=page!==id;
 focusTop(get(id).querySelector("h1"));
}
get("guess").onkeydown=e=>{if(e.key==="Enter")get("decode").click()};
get("decode").onclick=()=>{
 if(get("guess").value.trim().toUpperCase()!==secret){
 get("hint").textContent="That seal is still shut. Check each number against the letters above.";
 get("guess").focus();get("guess").select();return;
 }
 openPage("two");
};
get("help").onclick=()=>{get("hint").textContent="Start with "+secret[0]+". The word has "+secret.length+" letters. A repeated number means a repeated letter."};
const board=get("board");
function paint(b,ink){
 b.dataset.ink=ink;
 b.textContent=ink==="pine"?"●":ink==="gold"?"★":"";
 b.setAttribute("aria-label",b.dataset.square+" "+(ink||"empty"));
 b.setAttribute("aria-pressed",String(!!ink));
}
if(board)for(let i=0;i<48;i++){
 const b=document.createElement("button");board.append(b);
 b.dataset.square="Row "+(1+Math.floor(i/8))+", column "+(1+i%8);
 paint(b,"");b.tabIndex=i===0?0:-1;
 b.onfocus=()=>{for(const cell of board.children)cell.tabIndex=cell===b?0:-1};
 b.onclick=()=>paint(b,b.dataset.ink?"":get("three").hidden?"pine":"gold");
 b.onkeydown=e=>{
 const step={ArrowRight:1,ArrowLeft:-1,ArrowUp:-8,ArrowDown:8}[e.key];
 if(step){e.preventDefault();board.children[i+step]?.focus()}
 };
}
function select(i){
 if(choice!==i){
   get("idea").value="";
   if(board){get("artHome").append(get("art"));get("ink").textContent="Tap squares to draw in pine ink. Tap again to erase. Or use arrows and Space.";for(const b of board.children)paint(b,"")}
   else get("last").value="";
 }
 choice=i;
 routes.forEach((b,j)=>b.setAttribute("aria-pressed",String(i===j)));
 get("answer").hidden=i<0;
}
routes.forEach((b,i)=>b.onclick=()=>{select(i);get("answer").scrollIntoView({block:"nearest"})});
get("finish").onclick=()=>{
 if(choice<0)return;
 const line=get("idea").value.trim();
 get("place").textContent=routes[choice].querySelector("b").textContent.slice(4);
 get("thought").textContent=line || routes[choice].querySelector("span").textContent;
 get("twist").textContent=get("turn"+choice).textContent;
 if(board){get("artEnd").append(get("art"));get("ink").textContent="Your new marks are gold stars. Tap a filled square to clear it."}
 else{
 const words=line.match(/[\\p{L}\\p{N}’'-]+/gu);
 get("cue").textContent=words?"Begin with “"+words.at(-1)+"”":"Your final line · optional";
 }
 openPage("three");
};

get("again").onclick=()=>{select(1-choice);openPage("two")};
function review(on){
 get("play").hidden=on;
 get("proof").hidden=!on;
 get("review").textContent=on?"Back to game":"Paper edition";
 if(on){get("proof").tabIndex=-1;focusTop(get("proof"))}
 else focusTop(document.querySelector(".letter:not([hidden]) h1"));
}
get("review").onclick=()=>review(get("proof").hidden);
get("reset").onclick=()=>{
 select(-1);get("idea").value="";get("guess").value="";get("hint").textContent="";
 get("thought").textContent="";get("twist").textContent="";get("place").textContent="";
 review(false);openPage("one");
};
get("print").onclick=()=>window.print();
</script></body></html>`;
}
