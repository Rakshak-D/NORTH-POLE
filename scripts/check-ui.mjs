import { chromium } from "playwright";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const browser = await chromium.launch({ channel: "chrome" });
const base = process.env.APP_URL || "http://127.0.0.1:3198";
const root = "output/playwright/m3/";
try {
  const p = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await p.goto(base);
  const click = (name) => p.getByRole("button", { name }).click();
  await p.evaluate(() => document.fonts.ready);
  for (const width of [320, 390, 768, 981, 1041, 1440]) {
    await p.setViewportSize({ width, height: width === 1440 ? 900 : 844 });
    assert(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
    );
  }
  for (const role of [
    "Fictional recipient and interests",
    "Currency",
    "My budget",
  ]) {
    await p.keyboard.press("Tab");
    assert(
      await p
        .getByLabel(role)
        .evaluate(
          (el) =>
            el === document.activeElement &&
            getComputedStyle(el).outlineStyle !== "none",
        ),
    );
  }
  await click("Noor’s");
  await p.route("**/api/workshop", (route) => route.fulfill({ status: 429 }), {
    times: 1,
  });
  await click("Send to");
  await p.getByText(/post room is full/).waitFor();
  const record = JSON.parse(
    readFileSync("output/playwright/stamp/live1440.json", "utf8"),
  );
  assert(record.events[0].tag.stamp === "Over budget");
  await p.route("**/api/workshop", (route) =>
    route.fulfill({
      contentType: "application/x-ndjson",
      body:
        JSON.stringify(record.events[0]) +
        "\n" +
        JSON.stringify({ error: "Test replay ends after the first tag." }) +
        "\n",
    }),
  );
  await p.evaluate(() => {
    const label = document.createElement("div");
    label.textContent = "TEST REPLAY · M1 recorded over-budget proposal";
    label.style.cssText =
      "position:fixed;left:0;top:0;background:#30251f;color:white;padding:12px;z-index:9";
    document.body.append(label);
  });
  await click("Resend");
  await p.getByText("Over budget", { exact: false }).first().waitFor();
  await p.waitForTimeout(1350);
  assert(await p.locator(".stamp").isVisible());
  await p.screenshot({ path: root + "stamp-replay.png", fullPage: true });
  console.log(
    "Simulated 429 recovery and recorded M1 tag replay passed. Keyboard focus, labels and input width at 320/390/768/1440 passed.",
  );
} finally {
  await browser.close();
}
