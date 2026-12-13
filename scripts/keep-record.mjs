// Full recorded walkthrough, mocked stream only. node scripts/keep-record.mjs <WxH> <gift> <outdir>
import { chromium } from "playwright"; import { readFileSync, mkdirSync, renameSync } from "node:fs";
const [size = "1440x900", name = "base-0", out = "output/keep/walk"] = process.argv.slice(2); const [w, h] = size.split("x").map(Number);
mkdirSync(out, { recursive: true });
const fixture = JSON.parse(readFileSync("public/recorded.json")); const j = JSON.parse(readFileSync(`output/gift/${name}.json`, "utf8")); const story = j.story ?? j;
const b = await chromium.launch({ channel: "chrome" });
const ctx = await b.newContext({ viewport: { width: w, height: h }, hasTouch: w < 600, recordVideo: { dir: out, size: { width: w, height: h } } });
const p = await ctx.newPage();
await p.route("**/api/workshop**", (r) => r.fulfill({ contentType: "application/x-ndjson", body: [...fixture.events, { story }].map((e) => JSON.stringify(e)).join("\n") + "\n" }));
const click = (n) => p.getByRole("button", { name: n, exact: true }).click(); const f = p.frameLocator("iframe"); const pause = (ms) => p.waitForTimeout(ms);
await p.goto(process.env.APP_URL || "http://127.0.0.1:3461"); await p.locator("[data-warm]").waitFor(); await pause(900);
await p.locator("textarea").click(); await p.keyboard.type(fixture.input.text, { delay: 14 }); await p.locator("#amount").fill("40");
await p.getByRole("checkbox").check(); await pause(600); await click("Send to the workshop");
await p.locator("[data-scene=council]").waitFor(); await pause(2600); await click("Break Santa’s seal"); await p.locator("[data-scene=verdict]").waitFor(); await pause(1600);
await click("Open story gift"); await pause(1400); await click("Untie the ribbon"); await p.locator(".gp-table").waitFor(); await pause(1500);
await p.locator("#personal").click(); await p.keyboard.type("I cannot wait to see what you make of this one.", { delay: 25 }); await pause(500);
await click("Wrap and play"); await f.locator("#guess").waitFor(); await pause(1800);
const secret = (await f.locator("#solution").textContent().catch(() => "")) || ""; const word = story.word.toUpperCase();
for (const ch of word) { await f.locator(`.tile[data-l="${ch}"]`).click(); await pause(220); }
await pause(900); await f.locator("#decode").click(); await pause(1700);
await f.locator(".route").first().click(); await pause(700);
if (story.mode === "mosaic") { const bb = await f.locator("#board").boundingBox(); await f.locator("#mirror").click(); await p.mouse.move(bb.x + bb.width * .6, bb.y + bb.height * .15); await p.mouse.down(); await p.mouse.move(bb.x + bb.width * .78, bb.y + bb.height * .45, { steps: 14 }); await p.mouse.move(bb.x + bb.width * .6, bb.y + bb.height * .85, { steps: 14 }); await p.mouse.up(); }
else { await f.locator("#idea").click(); await p.keyboard.type("The dunes hum, and the first star answers warm.", { delay: 30 }); }
await pause(1200); await f.locator("#finish").click(); await pause(1800);
if (story.mode !== "mosaic") { await f.locator("#last").click(); await p.keyboard.type("and everyone sat down to listen.", { delay: 30 }); await pause(600); }
await f.locator("#lastbtn").click(); await pause(3600);
await click("Edit note"); await pause(900); await click("Wrap and play"); await pause(800); await click("Back to Santa"); await pause(1500);
const v = p.video(); await ctx.close(); renameSync(await v.path(), `${out}/walk-${w}.webm`); await b.close(); console.log("recorded", w);
