// The paper game travels without font downloads or linked stylesheets.
export const paper = `
:root{--ink:#241915;--navy:#14243a;--stock:#fff8e6;--red:#882639;--green:#255347;--gold:#e3a93a;--u:4px;--rule:2px solid var(--navy);--book:Georgia,serif;--pen:"Kalam","Segoe Print",cursive}
*{box-sizing:border-box}
[hidden]{display:none!important}
body{margin:0;color:var(--ink);background:var(--navy);font:18px/1.4 var(--book);overflow-wrap:anywhere}
main{width:min(100%,680px);margin:auto;padding:0 12px 16px}
header,nav,.entry{display:flex;align-items:center;gap:12px;justify-content:space-between;flex-wrap:wrap}
header,nav{color:var(--stock);padding:12px 0;font-size:16px}
header strong,small,footer{font-size:14px;letter-spacing:.09em;font-weight:900;text-transform:uppercase}
header strong{color:var(--gold)}
.letter,article{position:relative;padding:clamp(16px,5vw,36px);background:var(--stock);border-top:8px solid var(--red);outline:1px solid var(--green);outline-offset:-8px}
.letter{animation:unfold .22s ease-out}
@keyframes unfold{from{opacity:.5;transform:translateY(6px)}}
@media(prefers-reduced-motion:reduce){.letter{animation:none}}
.seal{float:right;margin:0 0 8px 8px;width:48px;line-height:44px;border:2px solid var(--red);outline:1px dashed var(--red);outline-offset:3px;text-align:center;font-size:28px;color:var(--red);font-weight:900;transform:rotate(6deg)}
small{color:var(--green)}
h1,h2{font-size:clamp(32px,7vw,48px);line-height:1.05;letter-spacing:-.04em;color:var(--red);margin:12px 0}
p{margin:12px 0}
.tiles{display:grid;grid-template-columns:repeat(6,1fr);margin-top:20px;border:1px solid}
.tiles span{text-align:center;border:1px dashed var(--green);font-weight:900;font-size:24px;padding:4px 0}
.tiles small{display:block;font-size:16px;color:var(--red);letter-spacing:0}
.cipher{font-size:clamp(20px,4vw,28px);font-weight:bold;text-align:center;color:var(--green);padding:8px 0;border-bottom:2px dashed}
button,input,textarea{font:inherit;color:inherit;border:var(--rule);border-radius:0;padding:8px 12px;min-height:44px}
button{background:var(--green);color:var(--stock);border-color:transparent;font-weight:bold;cursor:pointer}
button:active{transform:translateY(1px)}
label{display:block;font-weight:bold;margin:16px 0 4px}
input,textarea{background:transparent;min-width:0;flex:1;width:100%}
input{text-transform:uppercase}
textarea{display:block;margin-bottom:12px}
.link{background:none;color:inherit;text-decoration:underline;text-underline-offset:4px;padding:4px}
nav{gap:4px;padding:4px 0}
.route{display:block;width:100%;text-align:left;margin:12px 0;background:none;border-color:var(--green);color:var(--ink);font-weight:400}
.route b{display:block;color:var(--green);margin-bottom:4px}
.route[aria-pressed=true]{background:var(--green);color:var(--stock)}
.route[aria-pressed=true] b{color:var(--stock)}
.route[aria-pressed=true] b:before{content:"✓ "}
@media(hover:hover){button:hover{background:var(--red);color:var(--stock)}.route:hover b{color:inherit}}
:focus-visible{outline:3px solid var(--gold);outline-offset:2px;box-shadow:0 0 0 2px var(--navy)}
h1:focus,article:focus{outline:none;box-shadow:none}
blockquote{margin:20px 0;padding:0 0 0 16px;border-left:4px solid var(--green);font:italic 1.15em var(--book)}
#twist{font-weight:bold;font-size:1.25em}
.invite{border-top:1px dashed;padding-top:16px;color:var(--red);font:1.2em/1.4 var(--pen)}
article section{border-bottom:2px dashed;padding:16px 0}
footer{padding-top:12px}
@media(max-width:430px){body{font-size:16px}header span{font-size:14px}.entry{gap:4px}.link{font-size:15px}.letter,article{padding:20px}.seal{width:36px;line-height:32px;font-size:21px}small{font-size:12px}}
.clue{font-style:italic;color:var(--green);border-block:1px dashed;padding:8px 0}
aside{border-left:4px double var(--red);padding-left:12px;margin:12px 0}
aside p{margin:0;font-style:italic}
#board,.squares{display:grid;grid-template-columns:repeat(8,1fr);width:min(100%,320px);margin:12px auto}
#board button,.squares i{min-height:0;aspect-ratio:1;padding:0;background:transparent;border:1px solid var(--green);color:var(--green)}
#board [data-ink=pine]{color:var(--stock);background:var(--green)}
#board [data-ink=gold]{color:var(--ink);background:var(--gold)}
#board button:focus-visible{outline:3px solid var(--red);outline-offset:1px;z-index:1}
@page{margin:12mm}
@media print{
 body{background:white;color:black;font:11pt/1.25 var(--book)}
 #play,header,nav,.screen{display:none!important}
 main{width:100%;padding:0}#proof[hidden],#proof{display:block!important;background:white;border:none;outline:none;padding:0}
 article section{padding:3mm 2mm;break-inside:avoid;border-bottom:1pt dashed}
 .tiles{grid-template-columns:repeat(12,1fr);margin:2mm 0}
 .tiles span{font-size:14pt;padding:1mm;border:1px solid}
 .tiles small,small,footer{font-size:10pt;color:black}
 .clue{padding:1mm 0;color:black}
 h2{font-size:18pt;margin:1mm 0}
 p,.cipher,.invite{margin:2mm 0;padding:0;font:11pt/1.25 var(--book)}
 .cipher{font-weight:bold;border:none}.invite{padding-top:2mm;font-style:italic}
 .squares{width:40mm;margin:1mm auto}footer{padding:2mm}aside{margin:1mm 0}
}
`;
