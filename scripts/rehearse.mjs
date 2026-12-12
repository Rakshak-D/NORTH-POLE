// A timed dress rehearsal against a saved Groq run. The live recording uses browser.mjs.
import { chromium } from "playwright";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
const run = JSON.parse(readFileSync("docs/m3/groq.json", "utf8"))[0];
assert(run.events.at(-1).verdict);
const browser = await chromium.launch({ channel: "chrome" });
try {
  const p = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await p.route("**/api/workshop", (route) => {
    assert.deepEqual(route.request().postDataJSON(), run.input);
    return route.fulfill({
      contentType: "application/x-ndjson",
      body: run.events.map((e) => JSON.stringify(e)).join("\n") + "\n",
    });
  });
  await p.goto(process.env.APP_URL || "http://127.0.0.1:3198");
  await p.evaluate(() => document.fonts.ready);
  await p.evaluate(() => {
    const badge = document.createElement("b");
    badge.style.cssText =
      "position:fixed;left:0;bottom:0;background:#30251f;color:white;padding:6px;z-index:10";
    badge.textContent = "Rehearsal · recorded Groq run";
    document.body.append(badge);
  });
  const start = Date.now();
  const cue = async (s, label) => {
    await p.waitForTimeout(Math.max(0, start + s * 1000 - Date.now()));
    console.log(((Date.now() - start) / 1000).toFixed(2), label);
  };
  const click = (name) => p.getByRole("button", { name }).click();
  await cue(0, "Solo introduction · recorded fictional exchange");
  await cue(12, "Type letter and enter budget");
  await p.locator("textarea").pressSequentially(run.input.text, { delay: 120 });
  await p.getByLabel("Currency").selectOption(run.input.currency);
  await p
    .getByLabel("My budget")
    .pressSequentially(run.input.budget, { delay: 130 });
  await cue(32, "Send and read three tags");
  await click("Send to");
  for (const [s, label] of [
    [49, "Next gift"],
    [64, "Next gift"],
    [79, "Hear the debate"],
    [99, "Next elf"],
    [115, "Next elf"],
    [132, "Break Santa"],
  ]) {
    await cue(s, label);
    await click(label);
    await p.waitForTimeout(1200);
    if (s === 79 || s === 99 || s === 115)
      await p.screenshot({
        path: ".cache/m3-stage" + s + ".png",
        fullPage: true,
      });
  }
  await p.locator(".reply").waitFor();
  assert(
    (await p.locator(".reply").innerText()).includes(
      run.events.at(-1).verdict.reason,
    ),
  );
  await cue(153, "Show revision");
  await click("Add a constraint");
  await p
    .locator("textarea")
    .pressSequentially(
      "No books or maps. I want something we can do together.",
      { delay: 90 },
    );
  await cue(162, "Challenge and closing thought");
  await cue(180, "Ready for questions");
} finally {
  await browser.close();
}
