// Editorial cover using the application's own painted desk, cast and postmark.
import { chromium } from "playwright";
import assert from "node:assert/strict";
import { statSync } from "node:fs";
const browser = await chromium.launch({ channel: "chrome" });
try {
  const p = await browser.newPage({
    viewport: { width: 1500, height: 1000 },
    reducedMotion: "reduce",
  });
  await p.goto(process.env.APP_URL || "http://127.0.0.1:3198");
  await p.getByRole("button", { name: "Jun’s" }).click();
  await p.waitForFunction(() =>
    document.querySelector("textarea")?.value.startsWith("Jun"),
  );
  await p.evaluate(() => {
    const article = document.querySelector("article");
    const header = document.querySelector("header");
    article.replaceChildren(header, document.querySelector(".post"));
  });
  await p.addStyleTag({
    content: `
body:before{filter:brightness(.87)}
section{width:1030px; transform:translateY(-64px)}
article{padding:62px 20px 68px}
article:before{inset:15px}
.cast{height:348px;gap:10px;transform:translateY(27%)}
.cast i{width:300px}
header{color:var(--red);text-shadow:none}
header h1{font-size:113px;letter-spacing:.022em}
header h1:before,header h1:after{display:none}
header p{font:48px/1.2 var(--hand);color:var(--green);margin:20px 0 0}
.post{top:auto;bottom:-54px;right:30px;width:190px;transform:rotate(-10deg);background:var(--paper);box-shadow:0 4px 8px #40251b55;padding:8px}
`,
  });
  await p.evaluate(() => document.fonts.ready);
  const path = "docs/m3/thumbnail.png";
  assert(await p.locator("article header").count());
  await p.screenshot({ path });
  assert(statSync(path).size < 5000000);
  console.log(path, statSync(path).size, "bytes");
} finally {
  await browser.close();
}
