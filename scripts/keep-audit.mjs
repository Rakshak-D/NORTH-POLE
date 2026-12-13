// Layout, target-size and axe audit of the offline gift at every stage. node scripts/keep-audit.mjs
import { chromium, firefox, webkit } from "playwright";
import { readFileSync } from "node:fs"; import { pathToFileURL } from "node:url"; import path from "node:path";
const engine = process.env.ENGINE || "chromium";
const axe = process.env.AXE_PATH ? readFileSync(process.env.AXE_PATH, "utf8") : "";
const docs = (process.env.DOCS || "base-6,base-0,long,paired-8").split(",");
const sizes = (process.env.SIZES || "320x568,390x844,768x1024,1024x768,1440x900,1920x1080,844x390,667x375").split(",");
const b = await { chromium, firefox, webkit }[engine].launch(engine === "chromium" ? { channel: "chrome" } : {});
let bad = 0, checks = 0;
const fail = (m) => { bad++; console.log("FAIL", m); };
for (const d of docs) for (const sz of sizes) {
  const [w, h] = sz.split("x").map(Number);
  const ctx = await b.newContext({ viewport: { width: w, height: h }, hasTouch: w < 800 || h < 500, reducedMotion: sz === "390x844" ? "reduce" : "no-preference" });
  const p = await ctx.newPage(); const errs = []; p.on("pageerror", (e) => errs.push(String(e)));
  await p.goto(pathToFileURL(path.resolve(`output/keep/docs/${d}.html`)).href); await p.waitForTimeout(250);
  const secret = (await p.locator("#solution").textContent()).trim();
  const audit = async (stage) => {
    await p.waitForTimeout(stage === "note" ? 3200 : 1100); checks++;
    const r = await p.evaluate(() => {
      const iw = innerWidth, out = [];
      if (document.documentElement.scrollWidth > iw + 1) out.push("horizontal overflow " + document.documentElement.scrollWidth + ">" + iw);
      for (const el of document.querySelectorAll("main *")) {
        const cs = getComputedStyle(el); if (cs.visibility === "hidden" || cs.display === "none") continue;
        const rc = el.getBoundingClientRect(); if (!rc.width) continue;
        if (el.closest("[hidden]") || el.closest(".front,.flap")) continue;
        if (rc.right > iw + 1 || rc.left < -1) out.push("off-screen " + el.tagName + "." + el.className + " " + Math.round(rc.left) + ".." + Math.round(rc.right));
        if (/^(BUTTON|INPUT|TEXTAREA)$/.test(el.tagName) && !el.closest("#board")) { if (rc.height < 43.5 || rc.width < 43.5) { if (!(el.matches(".link") && rc.width >= 43.5)) out.push("small target " + el.id + el.className + " " + Math.round(rc.width) + "x" + Math.round(rc.height)); } }
        if (el.closest("#board") && el.tagName === "BUTTON" && rc.width < 30) out.push("tiny cell " + Math.round(rc.width));
        if (!el.matches(".sr") && el.scrollWidth > el.clientWidth + 2 && /^(P|H1|H2|B|SPAN|BLOCKQUOTE|LABEL)$/.test(el.tagName) && cs.overflow !== "visible") out.push("clipped text " + el.tagName + "#" + el.id);
      }
      return out;
    });
    r.forEach((m) => fail(`${engine} ${d} ${sz} ${stage}: ${m}`));
    if (axe) { await p.evaluate(axe); const v = await p.evaluate(async () => (await axe.run(document, { rules: { "color-contrast": { enabled: true } } })).violations.map((x) => x.id + "(" + x.nodes.length + ")")); v.forEach((m) => fail(`${engine} ${d} ${sz} ${stage}: axe ${m}`)); }
  };
  await audit("code");
  await p.locator("#guess").fill(secret); await p.locator("#decode").click(); await audit("fork");
  await p.locator(".route").first().click(); await audit("answer");
  if (await p.locator("#idea").count()) await p.locator("#idea").fill("a line");
  await p.locator("#finish").click(); await audit("twist");
  await p.locator("#lastbtn").click(); await audit("note");
  await p.locator("#review").click(); await audit("paper");
  if (errs.length) fail(`${d} ${sz}: page errors ${errs[0]}`);
  await ctx.close();
}
console.log(engine, "checks", checks, bad ? bad + " problems" : "clean");
await b.close(); process.exit(bad ? 1 : 0);
