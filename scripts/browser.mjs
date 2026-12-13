// Plays the whole journey in Chrome against a running server and keeps the
// evidence. Uses live inference. APP_URL defaults to the production review port.
import { chromium } from "playwright";
import assert from "node:assert/strict";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
// --replay answers with saved live runs, matched by exact letter, and keeps its
// pictures apart from the live ones. It checks the page, not the AI.
const replay = process.argv.includes("--replay");
const root = "output/playwright/m4/" + (replay ? "replay/" : "after/");
const saved = replay
  ? [
      ...["live-1440", "live-390"].map((f) =>
        JSON.parse(readFileSync("output/playwright/m4/after/" + f + ".json")),
      ),
      ...JSON.parse(readFileSync("docs/m4/evaluation.json")),
    ]
  : [];
const base = process.env.APP_URL || "http://127.0.0.1:3198";
mkdirSync(root, { recursive: true });
const browser = await chromium.launch({ channel: "chrome" });
// --only widths spends no quota. --only desktop and --only phone run live.
const chosen = process.argv[process.argv.indexOf("--only") + 1];
const part = (name) => !process.argv.includes("--only") || chosen === name;
const errors = [];
const done = (name) => console.log("ok", name);
async function open(width, height, options = {}) {
  const ctx = await browser.newContext({
    viewport: { width, height },
    ...options,
  });
  const page = await ctx.newPage();
  page.setDefaultTimeout(100000);
  page.on("pageerror", (e) => errors.push(e.message));
  if (replay)
    await page.route("**/api/workshop", async (route) => {
      const { text } = route.request().postDataJSON();
      const run = saved.find((r) => r.input.text === text && !r.error);
      assert(run, "no saved run for: " + text);
      // Long enough for Cancel to be pressed first.
      await new Promise((r) => setTimeout(r, 900));
      await route
        .fulfill({
          contentType: "application/x-ndjson",
          body: run.events.map((e) => JSON.stringify(e) + "\n").join(""),
        })
        .catch(() => {});
    });
  await page.goto(base);
  await page.evaluate(() => document.fonts.ready);
  const button = (name) => page.getByRole("button", { name });
  const snap = async (name, fullPage = false) => {
    assert(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      "sideways scroll at " + width,
    );
    await page.screenshot({
      path: root + name + "-" + width + ".jpg",
      quality: 86,
      fullPage,
    });
  };
  return { ctx, page, button, snap };
}
const read = async (response) =>
  (await response.text())
    .trim()
    .split("\n")
    .map((x) => JSON.parse(x));
function check(input, events) {
  const tags = events.filter((e) => e.tag).map((e) => e.tag);
  const notes = events.find((e) => e.notes).notes;
  const verdict = events.find((e) => e.verdict).verdict;
  const winner = tags.find((t) => t.id === verdict.pick);
  assert.equal(tags.length, 3);
  assert.equal(notes.length, 3);
  assert(winner && !winner.stamp);
  assert(Number(winner.price) <= Number(input.budget));
  assert(notes.some((n) => n.question === verdict.weighed));
  for (const x of [...tags, ...notes])
    assert(input.text.includes(x.evidence.replace(/^L\d+ /, "")));
  return winner;
}
try {
  // 1. Desktop, full motion, typed by hand, left to play on its own.
  if (part("desktop")) {
    const { ctx, page, button, snap } = await open(1440, 900, {
      recordVideo: { dir: ".cache", size: { width: 1440, height: 900 } },
    });
    await page.waitForTimeout(1200);
    await snap("letter");
    await page.keyboard.press("Tab");
    assert(
      await page
        .locator("textarea")
        .evaluate(
          (el) =>
            document.activeElement === el &&
            getComputedStyle(el).outlineStyle !== "none",
        ),
    );
    await page.keyboard.type(
      "Tomas is seventy and repairs old radios. He lives alone since the move. He says he doesn't want anything.",
      { delay: 42 },
    );
    await page.getByLabel("Currency").selectOption("EUR");
    await page.getByLabel("My budget").pressSequentially("30", { delay: 120 });
    const arrival = page.waitForResponse((r) =>
      r.url().endsWith("/api/workshop"),
    );
    const start = Date.now();
    await page.keyboard.press("Enter");
    const res = await arrival;
    const events = read(res).then((e) => [e, Date.now() - start]);
    for (let i = 0; i < 9; i++) {
      await page
        .locator(".line.said")
        .or(page.locator(".line"))
        .first()
        .waitFor();
      const spoken = await page.locator(".talk").innerText();
      await page.waitForTimeout(2100);
      await snap("beat" + i);
      // The next line must arrive without a click.
      await page.waitForFunction(
        (before) => document.querySelector(".talk").innerText !== before,
        spoken,
      );
    }
    await page.locator("button.tag").first().waitFor();
    await page.waitForTimeout(1600);
    await page.locator("button.tag").last().click();
    await button("Break Santa").waitFor();
    await page.waitForTimeout(900);
    await snap("choose");
    await button("Break Santa").click();
    await page.waitForTimeout(250);
    await snap("seal");
    await page.locator(".reply").waitFor();
    await page.waitForTimeout(2600);
    await snap("verdict", true);
    const [record, ms] = await events;
    const input = res.request().postDataJSON();
    const winner = check(input, record);
    writeFileSync(
      root + "live-1440.json",
      JSON.stringify({ input, ms, events: record }, null, 2) + "\n",
    );
    done(`desktop, plays by itself, ${ms} ms, ${winner.id}: ${winner.gift}`);
    await page.waitForTimeout(4000);
    const video = page.video();
    await ctx.close();
    if (!replay) await video.saveAs(root + "workshop.webm");
  }
  // 2. Phone with reduced motion. Nothing moves and nothing plays by itself.
  if (part("phone")) {
    const { ctx, page, button, snap } = await open(390, 844, {
      reducedMotion: "reduce",
      deviceScaleFactor: 2,
    });
    const alert = page.locator("article [role=alert]");
    await snap("letter");
    assert.equal(await page.evaluate(() => document.getAnimations().length), 0);
    await button("Send to").click();
    await alert.waitFor();
    done("empty letter is explained");
    await page.route("**/api/workshop", (r) => r.abort(), { times: 1 });
    await button("Noor’s").click();
    await button("Send to").click();
    await alert.waitFor();
    await snap("failure");
    await button("Watch a recorded").click();
    await page.getByText("Recorded live").waitFor();
    await page.locator(".line").first().waitFor();
    await snap("recorded");
    await button("Edit letter").click();
    done("broken connection offers a labelled recording");
    await button("Jun’s").click();
    await button("Send to").click();
    await button("Cancel").click();
    await page.locator("textarea").waitFor();
    assert((await page.locator("textarea").inputValue()).startsWith("Jun"));
    done("cancel keeps the letter");
    await page.route(
      "**/api/workshop",
      (r) => r.fulfill({ status: 429, body: "" }),
      { times: 1 },
    );
    await button("Send to").click();
    await alert.waitFor();
    assert((await alert.innerText()).includes("post room is full"));
    const arrival = page.waitForResponse((r) =>
      r.url().endsWith("/api/workshop"),
    );
    await button("Resend").click();
    const res = await arrival;
    done("busy post room can be retried");
    await page.locator(".line").first().waitFor();
    const first = await page.locator(".line").innerText();
    await page.waitForTimeout(9000);
    assert.equal(await page.locator(".line").innerText(), first);
    done("reduced motion waits for the reader");
    // Keyboard only from here to the verdict.
    for (let i = 0; i < 9; i++) {
      await snap("beat" + i);
      const next = page.locator("nav").getByRole("button", { name: "Next" });
      await next.focus();
      await page.keyboard.press("Enter");
    }
    const tag = page.locator("button.tag").first();
    await tag.focus();
    await page.keyboard.press("Space");
    assert.equal(await tag.getAttribute("aria-pressed"), "true");
    await button("Break Santa").focus();
    await snap("choose");
    await page.keyboard.press("Enter");
    await page.locator(".reply").waitFor();
    await snap("verdict", true);
    check(res.request().postDataJSON(), await read(res));
    done("keyboard reaches the verdict");
    await button("Add a PS").click();
    await page.locator("textarea").waitFor();
    await page.waitForTimeout(200);
    await page.keyboard.type("No books or paper.");
    const revised = page.waitForResponse((r) =>
      r.url().endsWith("/api/workshop"),
    );
    await button("Send to").click();
    const again = await revised;
    const input = again.request().postDataJSON();
    assert(input.text.endsWith("PS: No books or paper."));
    const events = await read(again);
    const winner = check(input, events);
    assert(!/\bbooks?\b|paper/i.test(winner.gift));
    writeFileSync(
      root + "live-390.json",
      JSON.stringify({ input, events }, null, 2) + "\n",
    );
    done("a PS changes the council: " + winner.gift);
    await ctx.close();
  }
  // 3. Other widths, using the recording so no quota is spent.
  for (const [width, height] of part("widths")
    ? [
        [320, 640],
        [768, 1024],
        [1280, 640],
        [1920, 1080],
      ]
    : []) {
    const { ctx, page, button, snap } = await open(width, height, {
      reducedMotion: "reduce",
    });
    await snap("letter");
    await page.route("**/api/workshop", (r) => r.abort());
    await button("Bea’s").click();
    await button("Send to").click();
    await button("Watch a recorded").click();
    for (let i = 0; i < 4; i++)
      await page.locator("nav").getByRole("button", { name: "Next" }).click();
    await snap("council", true);
    for (let i = 0; i < 5; i++)
      await page.locator("nav").getByRole("button", { name: "Next" }).click();
    await button("Break Santa").click();
    await page.locator(".reply").waitFor();
    await page.locator(".reply").getByText("Recorded live").waitFor();
    await snap("verdict", true);
    await ctx.close();
    done(width + " wide");
  }
  assert.deepEqual(errors, []);
  console.log(
    "Browser checks passed" + (replay ? " on replayed live runs" : ""),
  );
} finally {
  await browser.close();
}
