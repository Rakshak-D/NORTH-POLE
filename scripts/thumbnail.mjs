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
  // Same stage, fewer words. Only the title goes on the paper.
  await p.evaluate(() => {
    const article = document.querySelector("article");
    article.replaceChildren(
      document.querySelector("header"),
      document.querySelector(".post"),
    );
  });
  await p.addStyleTag({
    content: `
.sound{display:none}
.peek{margin:0}
.peek .figure{width:330px;margin:0 6px -43px}
article{width:1080px;padding:84px 20px 92px}
article:before{inset:16px}
header{color:var(--red);text-shadow:none}
header h1{font-size:122px;letter-spacing:.02em}
header h1:before,header h1:after{display:none}
header p{font:50px/1.2 var(--hand);color:var(--green);margin:18px 0 0}
.post{top:auto;bottom:30px;right:40px;width:124px;transform:rotate(-8deg)}
`,
  });
  await p.evaluate(() => document.fonts.ready);
  const path = "docs/m4/thumbnail.png";
  assert(await p.locator("article header").count());
  await p.screenshot({ path });
  assert(statSync(path).size < 5000000);
  console.log(path, statSync(path).size, "bytes");
} finally {
  await browser.close();
}
