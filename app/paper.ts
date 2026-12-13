// The gift travels as one file: no font downloads, no linked sheets, no images.
// Colour comes from the deterministic theme (lib/keepsake) as custom properties.
const delays = Array.from(
  { length: 40 },
  (_, i) =>
    `.words span:nth-child(${i + 1}){animation-delay:${180 + i * 70}ms}`,
).join("");

export const paper =
  `
:root{--paper:#fff8e6;--ink:#241915;--deep:#14243a;--mid:#882639;--accent:#c98a1d;--glow:#f1c35a;--turn:2deg;
--book:"Iowan Old Style","Palatino Linotype",Palatino,Georgia,serif;
--pen:"Segoe Print","Bradley Hand","Chalkboard SE","Comic Sans MS",cursive;
--head:var(--book)}
.face-script{--head:"Segoe Script","Bradley Hand","Snell Roundhand","Lucida Handwriting",cursive}
.face-slab{--head:Rockwell,"Roboto Slab","Courier New",Georgia,serif}
*{box-sizing:border-box}
[hidden]{display:none!important}
html{background:var(--deep)}
body{margin:0;min-height:100vh;min-height:100dvh;position:relative;color:var(--ink);font:18px/1.45 var(--book);overflow-wrap:anywhere;
background:radial-gradient(120% 70% at 50% -8%,var(--mid),var(--deep) 64%)}
.field{position:fixed;inset:0;width:100%;height:100%;color:var(--glow);opacity:.07;pointer-events:none;z-index:0}
main{position:relative;z-index:1;width:min(100%,640px);margin:auto;padding:0 14px max(22px,env(safe-area-inset-bottom))}
header{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:max(14px,env(safe-area-inset-top)) 0 4px;color:var(--paper)}
header strong{font:800 12px var(--book);letter-spacing:.18em;text-transform:uppercase;color:var(--glow)}
.steps{display:flex;gap:8px;list-style:none;margin:0;padding:0}
.steps li{width:28px;height:28px;border-radius:50%;border:2px solid var(--glow);display:grid;place-items:center;font:800 13px var(--book);color:var(--glow);transition:background .25s,color .25s}
.steps li[data-on="1"]{background:var(--glow);color:var(--deep)}
.giant{position:fixed;z-index:0;right:max(2vw,calc(50% - 780px));bottom:-5vh;width:min(50vh,440px);color:var(--glow);opacity:.13;rotate:var(--turn);pointer-events:none;display:none}
.giant svg{width:100%;height:auto}
@media(min-width:1000px) and (min-height:700px){.giant{display:block}main{width:min(100%,700px)}body{font-size:19px}h1{font-size:clamp(40px,5vw,58px)}}
.sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}

.letter{position:relative;margin-top:64px;perspective:1100px}
.flap{position:absolute;left:0;right:0;top:-60px;height:60px;z-index:3;pointer-events:none;background:linear-gradient(color-mix(in srgb,var(--mid) 78%,#fff),var(--mid));clip-path:polygon(0 100%,50% 0,100% 100%);transform-origin:50% 100%;animation:flap .7s .22s cubic-bezier(.3,.7,.2,1) both}
.front{position:absolute;inset:0;z-index:2;pointer-events:none;display:grid;place-items:center;background:linear-gradient(160deg,var(--mid),var(--deep));border-radius:3px;animation:away .5s .62s cubic-bezier(.5,0,.8,.4) forwards}
.wax{display:grid;place-items:center;width:64px;height:64px;border-radius:50%;background:radial-gradient(circle at 35% 30%,var(--glow),var(--accent) 70%);color:var(--deep);font:900 22px var(--book);box-shadow:0 3px 0 rgb(0 0 0/.35);animation:crack .34s .12s ease-in both}
.wax svg{width:30px;height:30px}.wax em{font-style:normal;position:absolute;font-size:0}
.quick .flap{animation-duration:.5s;animation-delay:.05s}
.quick .front{animation-duration:.36s;animation-delay:.34s}
@keyframes flap{from{transform:rotateX(180deg)}to{transform:rotateX(0)}}
@keyframes away{to{opacity:0;transform:translateY(34px);visibility:hidden}}
@keyframes crack{60%{transform:scale(1.18) rotate(8deg);opacity:1}to{transform:scale(1.5) rotate(14deg);opacity:0}}
.sheet{position:relative;padding:clamp(20px,5.4vw,38px);background:var(--paper);border-radius:3px;
box-shadow:0 22px 40px -18px rgb(0 0 0/.65),0 0 0 1px rgb(0 0 0/.18);outline:1px solid color-mix(in srgb,var(--mid) 45%,transparent);outline-offset:-9px}
.sheet>.mark.big{position:absolute;right:16px;top:14px;width:76px;height:76px;color:var(--mid);opacity:.16;rotate:var(--turn)}
small{display:block;font-size:12px;font-weight:800;letter-spacing:.14em;text-transform:uppercase;color:var(--mid)}
h1,h2{font-family:var(--head);font-weight:700;font-size:clamp(34px,9vw,52px);line-height:1.04;color:var(--mid);margin:10px 0 14px;text-wrap:balance;letter-spacing:-.02em;max-width:calc(100% - 70px)}
.face-serif h1{font-style:italic;font-weight:600}
.face-script h1{font-size:clamp(32px,8.4vw,48px);letter-spacing:0;line-height:1.12}
.face-slab h1{text-transform:uppercase;letter-spacing:.015em;font-size:clamp(28px,7.4vw,42px);line-height:1.1}
h1:focus,article:focus{outline:none}
p{margin:12px 0}

.slots{display:flex;flex-wrap:wrap;justify-content:center;gap:8px;margin:20px 0 8px}
.slot{display:grid;grid-template-rows:auto 1fr;width:44px;height:68px;text-align:center;border-bottom:3px solid var(--mid);position:relative}
.slot small{font-size:13px;letter-spacing:0;color:var(--mid)}
.slot b{font:700 34px/1.3 var(--head);color:var(--ink);text-transform:uppercase}
.solved .slot{border-color:var(--accent)}
.solved .slot b{animation:stamp .4s both}
.solved .slot:nth-child(2) b{animation-delay:.06s}.solved .slot:nth-child(3) b{animation-delay:.12s}.solved .slot:nth-child(4) b{animation-delay:.18s}.solved .slot:nth-child(5) b{animation-delay:.24s}.solved .slot:nth-child(6) b{animation-delay:.3s}.solved .slot:nth-child(7) b{animation-delay:.36s}.solved .slot:nth-child(8) b{animation-delay:.42s}
@keyframes stamp{40%{transform:scale(1.35);color:var(--mid)}}
.tiles{display:grid;grid-template-columns:repeat(6,1fr);gap:6px;margin:14px 0}
.tile{display:grid;place-items:center;min-height:50px;padding:2px 0;background:color-mix(in srgb,var(--mid) 7%,var(--paper));color:var(--ink);border:1px solid color-mix(in srgb,var(--mid) 50%,transparent);border-radius:3px;font:800 22px/1 var(--book);cursor:pointer;transition:transform .12s,background .12s}
.tile small{font-size:12px;letter-spacing:0;color:var(--mid);margin-bottom:2px}
.tile:active{transform:translateY(2px) scale(.96);background:var(--glow)}
@media(hover:hover){.tile:hover{background:var(--glow)}}
label{display:block;font-weight:800;margin:18px 0 4px;font-size:15px;letter-spacing:.02em}
.entry{display:flex;gap:8px;align-items:stretch}
input,textarea{font:inherit;color:var(--ink);background:transparent;border:0;border-bottom:2px solid var(--mid);border-radius:0;padding:8px 2px;min-height:48px;min-width:0;flex:1;width:100%}
input{text-transform:uppercase;letter-spacing:.2em;font-weight:800;font-size:22px}
input:focus-visible,textarea:focus-visible{outline:none;background:color-mix(in srgb,var(--glow) 24%,transparent);box-shadow:0 3px 0 var(--accent)}
textarea{display:block;resize:vertical;margin-bottom:12px;line-height:32px;padding:0 4px;min-height:96px;border-bottom:0;font-family:var(--pen);font-size:19px;
background:repeating-linear-gradient(transparent 0 31px,color-mix(in srgb,var(--mid) 38%,transparent) 31px 32px)}
button{font:inherit;color:inherit;border:0;border-radius:3px;padding:8px 14px;min-height:48px;cursor:pointer;font-weight:800;transition:transform .12s,box-shadow .12s,background .12s}
button:active{transform:translateY(2px)}
#decode,#finish,.lastbtn{background:var(--glow);color:var(--ink);box-shadow:0 3px 0 var(--accent)}
#decode:active,#finish:active,.lastbtn:active{box-shadow:0 1px 0 var(--accent)}
.solved #decode{animation:ready .9s .5s 2}
@keyframes ready{50%{transform:translateY(-3px)}}
#back,.ghost,#mirror,#wipe{background:transparent;border:2px solid var(--mid);color:var(--mid)}
#back{flex:0 0 52px;padding:0;font-size:20px}
#mirror[aria-pressed=true]{background:var(--mid);color:var(--paper)}
.link{background:none;color:inherit;text-decoration:underline;text-underline-offset:4px;padding:4px 8px;min-height:44px;font-weight:700}
#hint{min-height:1.4em;margin:8px 0 0;color:var(--mid);font-weight:700}
.clue{font-style:italic;color:var(--ink);border-block:1px dashed color-mix(in srgb,var(--mid) 55%,transparent);padding:8px 0}
.routes{display:grid;gap:10px;margin:14px 0}
.route{display:grid;grid-template-columns:52px 1fr;gap:2px 14px;align-items:center;width:100%;text-align:left;padding:12px 14px;min-height:76px;background:color-mix(in srgb,var(--mid) 6%,var(--paper));color:var(--ink);border:2px solid color-mix(in srgb,var(--mid) 55%,transparent);font-weight:400;border-radius:3px;transition:transform .15s,background .15s,border-color .15s}
.route .pm{grid-row:1/3;display:grid;place-items:center;width:52px;height:52px;border:2px dotted var(--mid);border-radius:50%;color:var(--mid);rotate:-8deg}
.route .pm svg{width:30px;height:30px}
.route b{display:block;font:800 18px var(--book);color:var(--mid)}
.route span{display:block}
.route[aria-pressed=true]{background:var(--mid);color:var(--paper);border-color:var(--mid)}
.route[aria-pressed=true] b{color:var(--paper)}.route[aria-pressed=true] .pm{color:var(--glow);border-color:var(--glow)}
.route[aria-pressed=true] b:before{content:"✓ ";color:var(--glow)}
@media(hover:hover){.route:hover{transform:translateY(-2px);border-color:var(--mid)}}
.sheet :focus-visible,.tile:focus-visible{outline:3px solid var(--mid);outline-offset:2px;box-shadow:0 0 0 2px var(--paper)}
input:focus-visible,textarea:focus-visible{outline:none}
.side :focus-visible,nav :focus-visible,header :focus-visible{outline:3px solid var(--glow);outline-offset:2px;box-shadow:0 0 0 2px var(--deep)}
#answer{animation:rise .35s both}
@keyframes rise{from{opacity:0;transform:translateY(10px)}}
blockquote{margin:18px 0;padding:0 0 0 16px;border-left:4px solid var(--accent);font:italic 1.12em var(--book)}
#twist{font:700 clamp(22px,5.6vw,30px)/1.22 var(--head);color:var(--ink);margin:16px 0;text-wrap:balance}
#place{max-width:calc(100% - 70px)}
.invite{border-top:1px dashed color-mix(in srgb,var(--mid) 60%,transparent);padding-top:16px;color:var(--mid);font:1.18em/1.5 var(--pen)}
.lastbtn{display:flex;align-items:center;gap:12px;width:100%;margin:22px 0 4px;text-align:left;position:relative;padding:14px 16px}
.lastbtn svg{flex:none;width:30px;height:30px}
.lastbtn[aria-expanded=true]{display:none}
.note{margin:22px 0 6px;padding:18px 18px 8px;background:color-mix(in srgb,var(--glow) 20%,var(--paper));border-left:5px solid var(--accent);border-radius:2px;animation:unfold .55s cubic-bezier(.2,.8,.2,1) both;transform-origin:50% 0}
@keyframes unfold{from{opacity:0;transform:scaleY(.6) translateY(-8px)}}
.note small{margin-bottom:6px}
.words{font:1.34em/1.45 var(--pen);color:var(--ink);margin:0 0 14px}
.words span{display:inline-block;margin-right:.28em;animation:ink .5s both}
@keyframes ink{from{opacity:0;transform:translateY(5px)}}
` +
  delays +
  `
.acts{display:flex;flex-wrap:wrap;gap:8px;margin-top:14px}
#art{margin:10px 0}
#ink{font-size:15px;margin:6px 0}
.tools{display:flex;gap:8px;justify-content:center;margin-top:8px}.tools button{min-height:44px;font-size:15px}
#board,.squares{display:grid;grid-template-columns:repeat(8,1fr);width:min(100%,328px);margin:10px auto;gap:0;padding:6px;background:color-mix(in srgb,var(--mid) 12%,var(--paper));border-radius:3px;touch-action:none}
#board button,.squares i{min-height:0;aspect-ratio:1;padding:0;background:var(--paper);border:1px solid color-mix(in srgb,var(--mid) 45%,transparent);border-radius:2px;color:var(--paper);font-size:15px;transition:transform .1s,background .1s}
#board [data-ink=pine]{background:var(--mid);border-color:var(--mid)}
#board [data-ink=gold]{background:var(--glow);color:var(--ink);border-color:var(--accent)}
#board [data-ink=gold]{animation:pop .22s both}
@keyframes pop{50%{transform:scale(1.18)}}
#board button:focus-visible{outline:3px solid var(--ink);outline-offset:0;z-index:1}
nav{display:flex;flex-wrap:wrap;justify-content:center;gap:2px 10px;padding:10px 0 0;color:var(--paper)}
nav .link{font-size:15px;opacity:.9}
article{position:relative;margin-top:14px;padding:clamp(18px,5vw,34px);background:#fff;color:#111;border-radius:3px}
article h1{max-width:100%;color:#111;font-size:clamp(26px,6vw,36px)}
article small{color:#333}
article section{border-bottom:2px dashed #888;padding:16px 0}
article .tiles{grid-template-columns:repeat(6,1fr)}
article .tiles span{display:grid;place-items:center;border:1px dashed #666;font:800 22px var(--book);padding:4px 0}
article .tiles small{font-size:12px;margin:0}
.cipher{font-size:clamp(20px,4vw,26px);font-weight:800;text-align:center;letter-spacing:.06em;padding:8px 0}
.screen{font-size:15px;color:#333}
footer{padding-top:12px;font-size:13px;font-weight:800;letter-spacing:.08em;text-transform:uppercase}
.crest{position:absolute;right:clamp(14px,4vw,30px);top:clamp(14px,4vw,30px);width:44px;height:44px;color:#222}.crest svg{width:100%;height:100%}
#card{display:none}
@media(max-width:379px){.tiles{grid-template-columns:repeat(4,1fr)}}
@media(max-width:360px){.slots{gap:5px}.slot{width:34px}.slot b{font-size:27px}header strong{font-size:10.5px;letter-spacing:.1em}.steps{gap:6px}.steps li{width:26px;height:26px}}
@media(max-width:430px){body{font-size:17px}.slot{width:38px;height:62px}.slot b{font-size:30px}.wax{width:54px;height:54px}.sheet>.mark.big{width:58px;height:58px}h1,h2,#place{max-width:calc(100% - 54px)}}
@media(prefers-reduced-motion:reduce){*,*:before,*:after{animation:none!important;transition:none!important}.flap,.front{display:none}}
@page{margin:12mm}
@media print{
 html:root{--paper:#fff;--ink:#111;--mid:#222;--accent:#444}
 html,body{min-height:0;height:auto;background:#fff;color:#111;font:10.5pt/1.3 var(--book)}
 article{margin:0;padding:0;border-radius:0}
 main{padding:0}
 #play,header,nav,.screen,.field{display:none!important}
 main{width:100%;padding:0}
 #proof,#proof[hidden]{display:block!important;background:#fff;padding:0}
 article section{padding:2.6mm 2mm;break-inside:avoid;border-bottom:1pt dashed #444}
 article .tiles{margin:2mm 0;gap:0}
 article .tiles span{font-size:13pt;padding:.8mm;border:.5pt solid #333}
 article small{font-size:9pt;color:#000}
 article h1{font-size:17pt;margin:1mm 0}
 p,.cipher,.invite{margin:1.8mm 0;padding:0;font:10.5pt/1.3 var(--book);color:#111}
 .cipher{font-weight:800;border:none}.invite{font-style:italic;border:none}
 .squares{width:44mm;margin:1mm auto;padding:0;background:#fff;gap:0}.squares i{border:.5pt solid #333;background:#fff}
 footer{padding:2mm;font-size:9pt;color:#000}
 body.keeping #proof,body.keeping #proof[hidden]{display:none!important}
 body.keeping #card{display:block!important;padding:10mm 4mm;text-align:center;border:1.2pt solid #222;outline:.5pt solid #222;outline-offset:-3mm}
 .crest{right:0;top:0;width:15mm;height:15mm}
 #card .crest.big{position:static;width:20mm;height:20mm;margin:0 auto 3mm}
 #card h2{max-width:100%;font-size:26pt;margin:2mm 0;color:#111}
 #card .squares{width:84mm;margin:5mm auto;gap:0}
 #card .squares i{-webkit-print-color-adjust:exact;print-color-adjust:exact}
 #card .squares i[data-k=pine]{background:#222}#card .squares i[data-k=gold]{background:#bbb}
 #card .line{font:italic 15pt/1.5 var(--book);margin:5mm 8mm}
 #card .twist{font:700 14pt/1.4 var(--head);margin:4mm 10mm}
 #card .from{font:italic 13pt/1.5 var(--book);margin:6mm 10mm;border-top:.5pt dashed #444;padding-top:4mm}
}
`;
