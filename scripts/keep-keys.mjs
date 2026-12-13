// Keyboard-only pass through the offline gift: every stop must show a visible focus indicator. node scripts/keep-keys.mjs <name>
import { chromium } from "playwright"; import { pathToFileURL } from "node:url"; import path from "node:path"; import assert from "node:assert/strict";
const name = process.argv[2] || "base-0";
const b = await chromium.launch({ channel: "chrome" }); const p = await b.newPage({ viewport: { width: 1000, height: 800 } });
await p.goto(pathToFileURL(path.resolve(`output/keep/docs/${name}.html`)).href); await p.waitForTimeout(1500);
const secret = (await p.locator("#solution").textContent()).trim();
const mark = () => p.evaluate(() => { const e = document.activeElement; const c = getComputedStyle(e); return { id: e.id || e.className || e.tagName, outline: c.outlineStyle !== "none" && parseFloat(c.outlineWidth) > 0, shadow: c.boxShadow !== "none", bg: c.backgroundColor }; });
let seen = 0;
const tab = async (n) => { for (let i = 0; i < n; i++) { await p.keyboard.press("Tab"); const m = await mark(); seen++; assert.ok(m.outline || m.shadow, "no focus indicator on " + m.id); } };
await tab(13);                                   // 12 key tiles, then the input
assert.equal(await p.evaluate(() => document.activeElement.id), "guess");
await p.keyboard.type(secret.toLowerCase());     // typing fills the slots
assert.equal((await p.locator(".slot b").allTextContents()).join(""), secret);
await p.keyboard.press("Enter");                 // opens envelope 2
await p.locator(".route").first().waitFor();
assert.equal(await p.evaluate(() => document.activeElement.tagName), "H1");
await tab(2); await p.keyboard.press("Enter");   // first route by keyboard
if (await p.locator("#board").count()) { await tab(1); for (const k of ["ArrowRight", "Space", "ArrowDown", "Space"]) await p.keyboard.press(k); assert.ok((await p.locator("[data-ink=pine]").count()) >= 1); }
await p.locator("#finish").focus(); await p.keyboard.press("Enter");
assert.equal(await p.evaluate(() => document.activeElement.tagName), "H1");
await p.locator("#lastbtn").focus(); await p.keyboard.press("Enter");
assert.equal(await p.locator("#noteBox").isVisible(), true);
console.log(name, "keyboard OK, stops checked:", seen);
await b.close();
