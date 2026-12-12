import { chromium } from "playwright";
import assert from "node:assert/strict";
import { writeFileSync } from "node:fs";
const root = "output/playwright/";
const base = process.env.APP_URL || "http://127.0.0.1:3196";
const browser = await chromium.launch({ channel: "chrome" });
const errors = [];
try {
  for (const width of [1440, 390]) {
    const desktop = width === 1440;
    const viewport = { width, height: desktop ? 900 : 844 };
    const ctx = await browser.newContext({
      viewport,
      reducedMotion: desktop ? "no-preference" : "reduce",
      ...(desktop ? { recordVideo: { dir: ".cache", size: viewport } } : {}),
    });
    const page = await ctx.newPage();
    page.setDefaultTimeout(118000);
    page.on("pageerror", (e) => errors.push(e.message));
    const button = (name) => page.getByRole("button", { name });
    const click = async (name) => button(name).click();
    const snap = async (name) => {
      await page.mouse.move(5, 5);
      await page.waitForTimeout(desktop ? 1050 : 200);
      assert(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      );
      await page.screenshot({
        path: root + name + width + ".png",
        fullPage: true,
      });
    };
    await page.goto(base);
    await page.mouse.move(5, 5);
    await page.evaluate(() => document.fonts.ready);
    await snap("letter");
    if (!desktop) {
      await click("Send to");
      await page.locator("article [role=alert]").waitFor();
      await page.route("**/api/workshop", (route) => route.abort(), {
        times: 1,
      });
      await click("Jun’s");
      await click("Send to");
      await page.locator("article [role=alert]").waitFor();
      await snap("failure");
      await click("Edit letter");
      await click("Send to");
      await click("Cancel");
    }
    await click("Noor’s");
    await page.waitForTimeout(1500);
    const response = page.waitForResponse((r) =>
      r.url().endsWith("/api/workshop"),
    );
    const start = Date.now();
    await button("Send to").press("Enter");
    await page.locator(".loading").waitFor();
    const res = await response;
    const saved = res.text().then((body) => ({
      ms: Date.now() - start,
      events: body
        .trim()
        .split("\n")
        .map((x) => JSON.parse(x)),
    }));
    for (const [index, name] of [
      "Next gift",
      "Next gift",
      "Hear the debate",
      "Next elf",
      "Next elf",
      "Break Santa",
    ].entries()) {
      await button(name).waitFor();
      await snap("scene" + index + "-");
      await page.waitForTimeout(desktop ? 1900 : 0);
      await click(name);
    }
    await button("Add a constraint").waitFor();
    await snap("verdict");
    const record = await saved;
    const tags = record.events.filter((e) => e.tag).map((e) => e.tag);
    const verdict = record.events.at(-1).verdict;
    assert(
      record.events
        .find((e) => e.notes)
        .notes.some((n) => n.question === verdict.weighed),
    );
    assert.equal(tags.length, 3);
    for (const tag of tags)
      assert(
        res
          .request()
          .postDataJSON()
          .text.includes(tag.evidence.slice(tag.clause.length + 1)),
      );
    assert(
      tags.some(
        (t) =>
          t.id === verdict.pick &&
          !t.stamp &&
          Number(t.price) <= 900 &&
          t.currency === "INR",
      ),
    );
    for (const n of record.events.find((e) => e.notes).notes)
      assert(
        tags.some(
          (t) =>
            t.id === n.target && n.gift === t.gift && n.speaker !== n.target,
        ),
      );
    writeFileSync(
      root + "live" + width + ".json",
      JSON.stringify(
        { input: res.request().postDataJSON(), ...record },
        null,
        2,
      ) + "\n",
    );
    console.log(width, record.ms, verdict.pick);
    await page.waitForTimeout(desktop ? 4500 : 0);
    if (!desktop) {
      await click("Add a constraint");
      assert((await page.locator("textarea").inputValue()).includes("Noor"));
      await page.locator("textarea").pressSequentially("No books.");
      await click("Send to");
      await page.locator("nav").getByText("Edit letter").waitFor();
      await click(/Cancel|Edit letter/);
    }
    const video = page.video();
    await ctx.close();
    if (video) await video.saveAs(root + "workshop.webm");
  }
  assert.deepEqual(errors, []);
  console.log("Browser checks passed");
} finally {
  await browser.close();
}
