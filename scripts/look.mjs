import { chromium } from "playwright";
const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage();
  page.on("pageerror", (e) => console.log(e.message));
  await page.goto("http://127.0.0.1:3196", { timeout: 60000 });
  console.log((await page.locator("body").innerText()).slice(0, 500));
  for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: width === 390 ? 844 : 900 });
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(1200);
    await page.screenshot({
      path: "output/playwright/" + process.argv[2] + width + ".png",
      fullPage: true,
    });
  }
} finally {
  await browser.close();
}
