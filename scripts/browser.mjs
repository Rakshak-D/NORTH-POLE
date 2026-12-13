// Poster regression gates. Mocked streams only; no inference.
//   APP_URL=http://127.0.0.1:3380 [ENGINE=firefox] node scripts/browser.mjs
import { chromium, firefox, webkit } from "playwright";
import assert from "node:assert/strict";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
const url = process.env.APP_URL || "http://127.0.0.1:3380";
const run = JSON.parse(readFileSync("public/recorded.json"));
const out = "output/browser/";
mkdirSync(out, { recursive: true });
const engineName = process.env.ENGINE || "chromium";
const engine = { chromium, firefox, webkit }[engineName];
const log = [];
const say = (...a) => { const l = a.join(" "); log.push(l); console.log(l); };
const split = (t) => t.match(/[^.!?;\n]+[.!?;]*\s*|[.!?;\n]+\s*/g).filter((x) => x.trim());
function council(text, budget, o = {}) {
  const parts = split(text).map((s, i) => "L" + (i + 1) + " " + s.trim());
  const ev = (i) => parts[i % parts.length], clause = (i) => parts[i % parts.length].split(" ")[0];
  const ids = ["Bramble", "Merry", "Pip"], gifts = o.gifts || ["Wool scarf", "Brass compass", "Tin lantern"];
  const rows = ids.map((id, i) => ({ tag: { id, clause: clause(i), gift: gifts[i], evidence: ev(i), price: String(Math.max(1, Math.floor(Number(budget) / 4))), currency: "USD", why: o.why || "Because the letter says so, and it is a good reason.", stamp: "" } }));
  const notes = ids.map((id, i) => ({ speaker: id, target: ids[(i + 1) % 3], gift: gifts[(i + 1) % 3], evidence: ev(i + 1), question: o.q || "Why this gift and not something simpler?", answer: o.a || "Because it will be used, not shelved.", outcome: ["concede", "hold", "bend"][i] }));
  rows.push({ notes });
  rows.push({ verdict: { pick: "Merry", weighed: notes.find((n) => n.speaker === "Pip").question, reason: o.reason || "The scarf is the one that will be worn.", tradeoff: "The compass is clever.", moment: "Give it in person." } });
  return rows;
}
const mock = (p, events, gap = { tag: 150, notes: 200, verdict: 200 }) => p.addInitScript(({ events, gap }) => {
  const real = window.fetch;
  window.fetch = (u, o) => {
    if (!String(u).includes("/api/workshop")) return real(u, o);
    window.__sent = (window.__sent || 0) + 1;
    const enc = new TextEncoder();
    const body = new ReadableStream({ async start(c) { for (const [i, e] of events.entries()) { await new Promise((r) => setTimeout(r, i < 3 ? gap.tag : i === 3 ? gap.notes : gap.verdict)); c.enqueue(enc.encode(JSON.stringify(e) + "\n")); } c.close(); } });
    return Promise.resolve(new Response(body, { status: 200 }));
  };
}, { events, gap });
const b = await engine.launch(engineName === "chromium" ? { channel: "chrome" } : {});
const ready = (p) => p.waitForFunction(() => { const t = document.querySelector("textarea"); return t && Object.keys(t).some((k) => k.startsWith("__reactProps")); }, null, { timeout: 20000 });
const fill = async (p, text, budget) => { await ready(p); await p.locator("textarea").fill(text); await p.locator("#amount").fill(budget); };
const send = (p) => p.getByRole("button", { name: "Send to the workshop", exact: true }).click();
const clipped = (p) => p.evaluate(() => { const st = [...document.querySelectorAll(".stamp, .santa")]; st.forEach((x) => (x.style.display = "none")); const out = [...document.querySelectorAll(".paper, .reply, .sheet, .pick, .decree, .lectern, .note, .ledge button")].filter((e) => e.offsetParent && (e.scrollWidth > e.clientWidth + 1 || (!e.matches(".sheet") && e.scrollHeight > e.clientHeight + 1))).map((e) => e.className + ":" + e.textContent.slice(0, 24) + ` [${e.scrollWidth}/${e.clientWidth} ${e.scrollHeight}/${e.clientHeight}]`); st.forEach((x) => (x.style.display = "")); return out; });
const offscreen = (p) => p.evaluate(() => { const w = innerWidth; return [...document.querySelectorAll(".paper, .reply, button:not(.elf), h1, h2")].filter((e) => e.offsetParent && getComputedStyle(e).visibility !== "hidden" && (e.getBoundingClientRect().right > w + 1 || e.getBoundingClientRect().left < -1) && !e.closest(".outside[inert]") && !e.closest(".reduced-skip")).map((e) => e.className + ":" + JSON.stringify(e.getBoundingClientRect())); });

/* 1 · layout at many sizes, three letters: opening, the room, the reply */
const sizes = process.env.SIZES ? process.env.SIZES.split(",") : ["320x540", "360x740", "390x844", "430x932", "768x1024", "1024x600", "1366x768", "1440x900", "1920x1080", "844x390", "720x450"];
const letters = [
  { name: "short", text: run.input.text, budget: "40", o: {} },
  { name: "long", text: ("Mira runs the night ferry and sorts parcels for the whole harbour. " .repeat(8)).slice(0, 498), budget: "500", o: { gifts: ["A very long hand-bound weatherproof logbook with brass corners", "Brass compass", "Tin lantern with a ridiculously long maker’s name stamped on it"], why: "Because the letter says so, and it is a good reason that stretches over several lines when the viewport is narrow and the typography is large.", q: "Why this gift and not something much simpler that costs less, weighs less and does not need a manual to understand?", a: "Because it will be used every single night on the ferry, not shelved, and because the whole harbour will see it in her hands.", reason: "She is out on the water every night; a gift that works in the dark and the wet is the one that will be used for years.", } },
];
for (const size of sizes) {
  const [width, height] = size.split("x").map(Number);
  for (const L of letters) {
    const ctx = await b.newContext({ viewport: { width, height }, hasTouch: width < 600 });
    const p = await ctx.newPage(); p.setDefaultTimeout(20000); const errs = [];
    p.on("pageerror", (e) => errs.push(e.message));
    await mock(p, council(L.text, L.budget, L.o));
    await p.goto(url); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(500);
    const open = await p.evaluate(() => { const r = document.querySelector('button[type=submit]').getBoundingClientRect(); return { bottom: r.bottom, vh: innerHeight, over: document.documentElement.scrollWidth - innerWidth }; });
    if (open.over > 0) errs.push("opening sideways scroll " + open.over);
    // the first action must be reachable on a laptop without scrolling
    if (height >= 740 && width >= 700 && open.bottom > open.vh) errs.push("Send is below the fold at opening: " + Math.round(open.bottom) + " > " + open.vh);
    await fill(p, L.text, L.budget); await send(p);
    await p.getByRole("button", { name: "Break Santa’s seal" }).waitFor({ timeout: 9000 });
    await p.waitForTimeout(1300);
    // the argument is still running; hold it still so a stamp mid-slam is not measured
    if (await p.getByRole("button", { name: "Pause the argument" }).count()) await p.getByRole("button", { name: "Pause the argument" }).click();
    await p.waitForTimeout(900);
    for (const [stage, extra] of [["room", 0], ["reply", 1]]) {
      if (extra) { await p.getByRole("button", { name: "Break Santa’s seal" }).click();
        // Check settled geometry, even when a slow browser starts the reveal late.
        await p.locator(".reply").waitFor();
        await p.waitForFunction(() => {
          const reply=document.querySelector(".reply");
          return reply && reply.contains(document.activeElement) &&
            !reply.getAnimations().some(a=>a.playState==="running") &&
            getComputedStyle(reply).transform==="none";
        });
      }
      const over = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      if (over > 0) errs.push(stage + " sideways scroll " + over);
      const cl = await clipped(p); if (cl.length) errs.push(stage + " clipped: " + cl.join(" | "));
      const off = await offscreen(p); if (off.length) errs.push(stage + " off-screen: " + off.join(" | "));
    }
    await p.screenshot({ path: `${out}${engineName}-${size}-${L.name}-reply.png`, fullPage: true });
    say(engineName, size, L.name, errs.length ? "FAIL " + errs.join("; ") : "clean");
    if (errs.length) process.exitCode = 1;
    await ctx.close();
  }
}

/* 2 · failure paths on the desks: 503 → note with two remedies, letter kept; cancel; double submit; refresh */
{
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } }); const p = await ctx.newPage(); p.setDefaultTimeout(20000);
  let calls = 0;
  await p.route("**/api/workshop", async (r) => { calls++; await new Promise((f) => setTimeout(f, 700)); await r.fulfill({ status: 503, body: "" }).catch(() => {}); });
  await p.goto(url); await p.waitForTimeout(800); await fill(p, run.input.text, run.input.budget);
  await p.locator("button[type=submit]").dblclick(); await p.waitForTimeout(150);
  await p.getByRole("button", { name: "Resend", exact: true }).waitFor();
  assert.equal(calls, 1, "double submit sends once");
  const alert = await p.locator(".note[role=alert]").innerText(); assert.match(alert, /offline/i);
  await p.screenshot({ path: out + engineName + "-error.png" });
  await p.getByRole("button", { name: "Watch a recorded council", exact: true }).click();
  await p.getByRole("button", { name: "Break Santa’s seal" }).waitFor();
  const label = await p.locator("output.recorded").textContent(); assert.match(label, /^Recorded live/);
  await p.getByRole("button", { name: "Break Santa’s seal" }).click(); await p.waitForTimeout(700);
  assert.ok(await p.locator("output.recorded").isVisible(), "recorded label stays visible on the reply");
  await p.getByRole("button", { name: "Return to my letter", exact: true }).click(); await p.waitForTimeout(1300);
  assert.equal(await p.locator("textarea").evaluate((e) => e.value), run.input.text, "return restores the visitor's own letter");
  say(engineName, "failure → recorded → return: clean (inference calls: 0)");
  // cancel a hung stream
  const p2 = await ctx.newPage(); p2.setDefaultTimeout(20000);
  await p2.addInitScript(() => { const real = fetch; window.fetch = (u, o) => String(u).includes("/api/workshop") ? new Promise((_, rej) => o?.signal?.addEventListener("abort", () => rej(new DOMException("a", "AbortError")))) : real(u, o); });
  await p2.goto(url); await p2.waitForTimeout(800); await fill(p2, run.input.text, run.input.budget); await send(p2);
  await p2.getByRole("button", { name: "Cancel and edit", exact: true }).click(); await p2.waitForTimeout(1300);
  assert.equal(await p2.locator("textarea").inputValue(), run.input.text);
  assert.equal(await p2.locator("textarea").evaluate((e) => document.activeElement === e), true);
  say(engineName, "cancel a hung stream: letter kept and focused");
  // refresh while waiting: nothing sticks
  const p3 = await ctx.newPage(); await mock(p3, council(run.input.text, "40"), { tag: 3000, notes: 3000, verdict: 3000 });
  await p3.goto(url); await p3.waitForTimeout(800); await fill(p3, run.input.text, "40"); await send(p3); await p3.waitForTimeout(800); await p3.reload();
  await p3.waitForTimeout(600);
  assert.equal(await p3.evaluate(() => document.querySelector("main").dataset.view), "outside", "reload returns to the opening");
  assert.equal(await p3.evaluate(() => window.__sent || 0), 0, "reload does not resend");
  // Firefox restores form fields on reload by itself; the app holds none of it
  if (engineName !== "firefox") assert.equal(await p3.locator("textarea").evaluate((e) => e.value), "", "reload returns to a fresh letter");
  await ctx.close();
}

/* 3 · reduced motion: nothing animates, everything settled and readable at once */
{
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: "reduce" }); const p = await ctx.newPage(); p.setDefaultTimeout(20000);
  await mock(p, council(run.input.text, "40"));
  await p.goto(url); await p.waitForTimeout(800); await fill(p, run.input.text, "40"); await send(p);
  await p.getByRole("button", { name: "Break Santa’s seal" }).waitFor(); await p.waitForTimeout(500);
  const running = await p.evaluate(() => document.getAnimations().filter((a) => a.playState === "running").map((a) => a.animationName || a.constructor.name));
  assert.deepEqual(running, [], "no running animations");
  assert.equal(await p.locator(".stamp").count(), 3, "all three outcomes landed immediately");
  assert.equal(await p.getByRole("button", { name: /argument/ }).count(), 0, "no autoplay controls to manage");
  await p.getByRole("button", { name: "Break Santa’s seal" }).click(); await p.waitForTimeout(200);
  assert.ok(await p.locator(".reply").isVisible());
  say(engineName, "reduced motion: zero running animations, outcomes pre-settled, reply immediate");
  await ctx.close();
}

/* 4 · keyboard only: Tab to Send, into the room, every control reachable, focus lands sensibly */
{
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } }); const p = await ctx.newPage(); p.setDefaultTimeout(20000);
  await mock(p, council(run.input.text, "40"));
  await p.goto(url); await ready(p); await p.locator("textarea").focus(); await p.keyboard.type(run.input.text); for (let i = 0; i < 5; i++) await p.keyboard.press("Tab"); /* three sample letters, currency, amount */ await p.keyboard.type("40");
  /* the optional gift checkbox sits before Send; some engines (Safari) skip checkboxes when tabbing */ let name = ""; for (let i = 0; i < 2 && !/Send to the workshop/.test(name); i++) { await p.keyboard.press("Tab"); name = await p.evaluate(() => document.activeElement.textContent); } assert.match(name, /Send to the workshop/);
  await p.keyboard.press("Enter"); await p.waitForTimeout(1500);
  const where = await p.evaluate(() => ({ at: document.activeElement.tagName + "." + document.activeElement.className + " in scene " + document.querySelector("main").dataset.scene, inside: !!document.activeElement.closest(".inside"), outsideFocusable: [...document.querySelectorAll(".outside button, .outside textarea")].some((e) => e.offsetParent && !e.closest("[inert]")) }));
  assert.equal(where.inside, true, "focus moves into the room (focus was on " + where.at + ")"); assert.equal(where.outsideFocusable, false, "the street is inert once you are inside");
  const seen = new Set();
  for (let i = 0; i < 80; i++) { await p.keyboard.press("Tab"); const t = await p.evaluate(() => { const e = document.activeElement; return (e.getAttribute("aria-label") || e.textContent || e.tagName).trim().slice(0, 40); }); seen.add(t); if (/Read full council/.test(t)) break; }
  for (const need of [/show the sentence behind their gift/, /Back this gift/, /Replay this exchange/, /Break Santa/, /Edit letter/, /Read full council/]) assert.ok([...seen].some((s) => need.test(s)), "reachable by keyboard: " + need);
  await p.locator(".envelope").focus(); await p.keyboard.press("Enter"); await p.waitForTimeout(900);
  assert.equal(await p.evaluate(() => document.activeElement.closest(".reply") !== null || document.activeElement.className === "reply"), true, "focus is inside the reply once opened");
  await p.keyboard.press("Tab"); const first = await p.evaluate(() => document.activeElement.textContent); assert.match(first, /Add a PS/, "reply actions follow the letter in order");
  say(engineName, "keyboard-only: letter → send → room → every control → reply: clean");
  await ctx.close();
}

/* 5 · axe */
if (engineName === "chromium" && process.env.AXE_PATH) {
  const axe = readFileSync(process.env.AXE_PATH, "utf8");
  for (const [width, height] of [[390, 844], [1440, 900]]) {
    const ctx = await b.newContext({ viewport: { width, height }, deviceScaleFactor: 2, hasTouch: width < 600, reducedMotion: "reduce" }); const p = await ctx.newPage(); p.setDefaultTimeout(20000);
    await mock(p, council(run.input.text, "40"));
    await p.goto(url); await p.waitForTimeout(800); await p.evaluate(axe);
    const audit = async (stage) => { const r = await p.evaluate(async () => { const x = await axe.run(document, { rules: { "color-contrast": { enabled: true } } }); return { v: x.violations.map((v) => v.id + ":" + v.nodes.length + " " + v.nodes.slice(0, 2).map((n) => n.target.join(" ")).join(",")), inc: x.incomplete.map((v) => v.id) }; }); say("axe", width, stage, r.v.length ? "VIOLATIONS " + r.v.join(" ; ") : "0 violations", r.inc.length ? "(incomplete: " + r.inc.join(",") + ")" : ""); if (r.v.length) process.exitCode = 1; };
    await audit("opening"); await fill(p, run.input.text, "40"); await send(p);
    await p.getByRole("button", { name: "Break Santa’s seal" }).waitFor(); await p.waitForTimeout(1500); await audit("room");
    await p.getByRole("button", { name: "Break Santa’s seal" }).click(); await p.waitForTimeout(500); await audit("reply");
    await ctx.close();
  }
}
await b.close();
writeFileSync(out + engineName + ".log", log.join("\n") + "\n");
