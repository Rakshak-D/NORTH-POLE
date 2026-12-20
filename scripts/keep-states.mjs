// Pending and failed gift states on the verdict, mocked stream. node scripts/keep-states.mjs <WxH> [outdir]
import { chromium } from "playwright"; import { readFileSync, mkdirSync } from "node:fs";
const [size = "1440x900", out = "output/keep/states"] = process.argv.slice(2); const [w, h] = size.split("x").map(Number); mkdirSync(out, { recursive: true });
const fixture = JSON.parse(readFileSync("public/recorded.json"));
const b = await chromium.launch({ channel: "chrome" }); const p = await (await b.newContext({ viewport: { width: w, height: h }, hasTouch: w < 600 })).newPage();
await p.route("**/api/workshop**", (r) => r.abort());
await p.addInitScript((events) => { const real = fetch; window.fetch = (u, o) => { if (u !== "/api/workshop") return real(u, o); return Promise.resolve(new Response(new ReadableStream({ start(c) { const e = new TextEncoder(); for (const x of events) c.enqueue(e.encode(JSON.stringify(x) + "\n")); window.endStory = (m) => { if (m === "failure") c.enqueue(e.encode(JSON.stringify({ story: null }) + "\n")); c.close(); }; } }))); }; }, fixture.events);
await p.goto(process.env.APP_URL || "http://127.0.0.1:3460"); await p.locator("[data-warm]").waitFor();
await p.locator("textarea").fill(fixture.input.text); await p.locator("#amount").fill("40"); await p.getByRole("checkbox").check();
await p.getByRole("button", { name: "Send to the workshop", exact: true }).click();
await p.getByRole("button", { name: "Break Santa’s seal", exact: true }).click(); await p.locator(".gift-status").waitFor(); await p.waitForTimeout(1800);
await p.screenshot({ path: `${out}/${w}-pending.png` });
await p.evaluate(() => window.endStory("failure")); await p.getByText(/Story gift unavailable/).waitFor(); await p.waitForTimeout(500);
await p.screenshot({ path: `${out}/${w}-failed.png` });
await b.close();
