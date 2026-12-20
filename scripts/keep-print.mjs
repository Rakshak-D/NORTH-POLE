// Prints the paper edition and the keepsake card to PDF, A4 and US Letter. node scripts/keep-print.mjs <name>
import { chromium } from "playwright";
import { pathToFileURL } from "node:url"; import path from "node:path"; import { mkdirSync } from "node:fs";
const name = process.argv[2] || "base-6"; mkdirSync("output/keep/print", { recursive: true });
const b = await chromium.launch({ channel: "chrome" });
const p = await b.newPage({ viewport: { width: 1000, height: 900 } });
await p.goto(pathToFileURL(path.resolve(`output/keep/docs/${name}.html`)).href);
for (const [fmt, tag] of [["A4", "a4"], ["Letter", "letter"]]) {
  await p.emulateMedia({ media: "print" });
  const pdf = await p.pdf({ format: fmt, path: `output/keep/print/${name}-paper-${tag}.pdf` });
  const pages = pdf.toString("latin1").match(/\/Type\s*\/Page\b/g).length;
  console.log(name, "paper", fmt, "pages", pages);
}
// keepsake card, built from a played page
await p.emulateMedia({ media: "screen" });
const secret = (await p.locator("#solution").textContent()).trim();
await p.locator("#guess").fill(secret); await p.locator("#decode").click();
await p.locator(".route").first().click();
if (await p.locator("#board").count()) { await p.locator("#board").scrollIntoViewIfNeeded(); const bb = await p.locator("#board").boundingBox(); await p.mouse.move(bb.x + bb.width * .55, bb.y + bb.height * .2); await p.mouse.down(); await p.mouse.move(bb.x + bb.width * .7, bb.y + bb.height * .8, { steps: 10 }); await p.mouse.up(); }
else await p.locator("#idea").fill("The teapots hum a tune.");
await p.locator("#finish").click(); await p.locator("#lastbtn").click();
if (await p.locator("#last").count()) await p.locator("#last").fill("and then it is morning");
await p.evaluate(() => { window.print = () => {}; });
for (const [fmt, tag] of [["A4", "a4"], ["Letter", "letter"]]) {
  await p.emulateMedia({ media: "screen" }); await p.locator("#keep").click();
  await p.emulateMedia({ media: "print" });
  const pdf = await p.pdf({ format: fmt, path: `output/keep/print/${name}-card-${tag}.pdf` });
  console.log(name, "card", fmt, "pages", pdf.toString("latin1").match(/\/Type\s*\/Page\b/g).length);
}
await b.close();
