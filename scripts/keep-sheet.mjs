// Contact sheet: node scripts/keep-sheet.mjs out.png cols cellWidth file::label ...
import { chromium } from "playwright";
import { writeFileSync, unlinkSync, readFileSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import os from "node:os";
const [out, cols, cell, ...items] = process.argv.slice(2);
const html = `<body style="margin:0;background:#111;color:#ddd;font:12px sans-serif"><div style="display:grid;grid-template-columns:repeat(${cols},${cell}px);gap:6px;padding:6px">${items
  .map((i) => { const [f, l = ""] = i.split("::"); return `<figure style="margin:0"><img src="${pathToFileURL(path.resolve(f)).href}" style="width:${cell}px;display:block"><figcaption style="padding:2px 0">${l}</figcaption></figure>`; })
  .join("")}</div>`;
const tmp = path.join(os.tmpdir(), "sheet-" + process.pid + ".html");
writeFileSync(tmp, html);
const b = await chromium.launch({ channel: "chrome" });
const p = await b.newPage({ viewport: { width: cols * (+cell + 6) + 6, height: 400 } });
await p.goto(pathToFileURL(tmp).href); await p.waitForLoadState("load");
await p.screenshot({ path: out, fullPage: true });
await b.close(); unlinkSync(tmp);
