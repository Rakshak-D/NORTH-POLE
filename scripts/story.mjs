// Offline browser tests. Stubs one council stream and never contacts a model.
import { chromium, firefox, webkit } from "playwright";
import assert from "node:assert/strict";
import { mkdirSync, readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
const base = process.env.APP_URL || "http://127.0.0.1:3418";
const engine = process.env.ENGINE || "chromium";
const dir = "output/stream/" + engine + "/";
mkdirSync(dir, { recursive: true });
const fixture = JSON.parse(readFileSync("public/recorded.json"));
const story = {
  title: "The Last Place at the Table",
  word: "soup",
  left: {
    place: "The Singing Stove",
    mystery: "Where does the singing stool hide its spoon?",
    twist: "What if the spoon could change the tune?",
  },
  right: {
    place: "The Long Table",
    mystery: "Which street fits inside a single bowl?",
    twist: "What if a tiny kitchen appeared in every window?",
  },
  invitation: "Let’s give the cook a seat and imagine the last verse together.",
};
const browser = await { chromium, firefox, webkit }[engine].launch(
  engine === "chromium" ? { channel: "chrome" } : {},
);
try {
  for (const width of [1440, 390, 320]) {
    story.mode = width === 390 ? "mosaic" : "relay";
    const height = width === 1440 ? 960 : width === 390 ? 844 : 568;
    const ctx = await browser.newContext({
      viewport: { width, height },
      hasTouch: width < 600,
      reducedMotion: width === 320 ? "reduce" : "no-preference",
    });
    const p = await ctx.newPage();
    const errors = [];
    p.on("pageerror", (e) => errors.push(String(e)));
    p.on("console", (m) => {
      if (
        m.type() === "error" &&
        /Content Security Policy|Refused to|sandboxed/i.test(m.text())
      )
        errors.push(m.text());
    });
    p.setDefaultTimeout(30000);
    let n = 0;
    await p.route("**/api/workshop**", (r) => {
      n++;
      assert.ok(r.request().url().endsWith("/api/workshop"));
      assert.equal(r.request().postDataJSON().makeGift, true);
      return r.fulfill({
        contentType: "application/x-ndjson",
        body:
          [...fixture.events, { story }]
            .map((e) => JSON.stringify(e))
            .join("\n") + "\n",
      });
    });
    const click = async (name) =>
      p.getByRole("button", { name, exact: true }).click();
    // WebKit injects a stylesheet during screenshots, violating the offline file’s nonce policy.
    // Keep CSP intact and exercise the same assertions without that instrumentation.
    const shot = async (name) =>
      engine === "webkit"
        ? Promise.resolve()
        : p.screenshot({
            path: dir + width + "-" + name + ".png",
            fullPage: false,
          });
    await p.goto(base, { timeout: 90000 });
    await p.locator("[data-warm]").waitFor();
    await p.locator("textarea").fill(fixture.input.text);
    await p.locator("#amount").fill("40");
    const opt = p.getByRole("checkbox");
    assert.equal(await opt.isChecked(), false);
    await opt.focus();
    await opt.press("Space");
    await shot("letter");
    await click("Send to the workshop");
    await p.locator("[data-scene=council]").waitFor();
    await click("Break Santa’s seal");
    await p.locator("[data-scene=verdict]").waitFor();
    const ready = async () => {
      const untie = p.getByRole("button", { name: "Untie the ribbon", exact: true });
      if (await untie.count()) await untie.click();
      await p.locator("#personal").waitFor();
    };
    await click("Open story gift");
    assert.equal(await p.locator("dialog").getAttribute("data-stage"), "wrap");
    await shot("parcel");
    await ready();
    await p.locator("#personal").fill("<script>");
    assert.ok(
      await p.getByRole("button", { name: "Wrap and play" }).isDisabled(),
    );
    await p.locator("#personal").fill("Let's invent the last verse together.");
    await shot("giver");
    await click("Wrap and play");
    const f = p.frameLocator("iframe");
    await f.locator("#guess").waitFor();
    await p.waitForTimeout(320);
    await shot("play");
    for (const loc of [p.locator("body"), f.locator("body")])
      assert.ok(await loc.evaluate((b) => b.scrollWidth <= b.clientWidth + 1));
    await f.locator("#guess").fill("wrong");
    await f.locator("#guess").press("Enter");
    await f.getByText(/still shut/).waitFor();
    await f.locator("#help").click();
    await f.locator("#guess").fill("");
    // The key is tappable: letters fill the slots and the word opens the seal.
    for (const ch of "SOUP") await f.locator(".tile[data-l=" + ch + "]").click();
    assert.equal(await f.locator("#guess").inputValue(), "SOUP");
    assert.equal((await f.locator(".slot b").allTextContents()).join(""), "SOUP");
    await f.getByText(/seal gives way/).waitFor();
    await f.locator("#back").click();
    assert.equal(await f.locator("#guess").inputValue(), "SOU");
    await f.locator("#guess").fill(" Soup ");
    await f.locator("#guess").press("Enter");
    await f.locator(".route").first().focus();
    await f.locator(".route").first().press("Enter");
    if (width === 390) {
      const cell = f.locator("#board button").first();
      await cell.press("ArrowRight");
      await f.locator("#board button").nth(1).press("Space");
      assert.equal(await f.locator("[data-ink=pine]").count(), 1);
      await shot("drawing");
    }
    await f.locator("#idea").fill("<secret> & my answer");
    await f.locator("#finish").click();
    assert.equal(await f.locator("#twist").textContent(), story.left.twist);
    assert.equal(
      await f.locator("#thought").textContent(),
      "<secret> & my answer",
    );
    if (width === 390) {
      await f.locator("#board button").first().click();
      assert.equal(await f.locator("[data-ink=gold]").count(), 1);
      assert.equal(await f.locator("[data-ink=pine]").count(), 1);
    } else assert.match(await f.locator("#cue").textContent(), /answer/);
    await f.locator("#lastbtn").click();
    assert.match(
      await f.locator("#noteBox").textContent(),
      /Let.s invent the last verse together/,
    );
    await f.locator("body").evaluate(() => {
      window.print = () => {};
    });
    await f.locator("#keep").click();
    assert.equal(
      await f.locator("#cardBody h2").textContent(),
      await f.locator("#place").textContent(),
    );
    assert.ok(await f.locator("body.keeping").count());
    await f.locator("#again").click();
    assert.equal(await f.locator("[data-ink=pine]").count(), 0);
    await f.locator("#finish").click();
    assert.equal(await f.locator("#twist").textContent(), story.right.twist);
    await f.locator("#reset").click();
    assert.equal(await f.locator("#guess").inputValue(), "");
    await f.locator("#review").click();
    await f.locator("#solution").waitFor();
    await shot("review");
    const saving = p.waitForEvent("download");
    await click("Save offline game");
    const file = dir + width + ".html";
    await (await saving).saveAs(file);
    const fileText = readFileSync(file, "utf8");
    assert.ok(!fileText.includes("my answer"));
    assert.ok(
      fileText.includes("Personalized dining stool") &&
        !fileText.includes(fixture.input.text),
    );
    await click("Edit note");
    assert.equal(
      await p.locator("#personal").inputValue(),
      "Let's invent the last verse together.",
    );
    await click("Wrap and play");
    await f.locator("#guess").waitFor();
    await click("Back to Santa");
    assert.equal(await p.locator("dialog").count(), 0);
    await click("Replay council");
    await click("Break Santa’s seal");
    await click("Open story gift");
    await ready();
    await click("Wrap and play");
    await f.locator("#guess").waitFor();
    // Escape must close the gift even when focus is inside the sandboxed game.
    await f.locator("#guess").focus();
    await p.keyboard.press("Escape");
    await p.locator("dialog").waitFor({ state: "detached" });
    await click("New letter");
    assert.equal(await p.locator("textarea").inputValue(), "");
    assert.equal(n, 1);
    assert.equal(await opt.isChecked(), false);
    const offline = await ctx.newPage();
    let remote = 0;
    offline.on("request", (r) => {
      if (/^https?:/.test(r.url())) remote++;
    });
    await ctx.setOffline(true);
    offline.on("pageerror", (e) => errors.push(String(e)));
    offline.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text());
    });
    await offline.goto(pathToFileURL(file).href);
    await offline.locator("#guess").fill("soup");
    await offline.locator("#guess").press("Enter");
    await offline.locator(".route").last().click();
    await offline.locator("#finish").click();
    assert.equal(
      await offline.locator("#twist").textContent(),
      story.right.twist,
    );
    if (engine === "chromium" && width === 1440) {
      await offline.emulateMedia({ media: "print" });
      assert.ok(await offline.locator("#proof").isVisible());
      const pdf = await offline.pdf({ path: dir + "story.pdf", format: "A4" });
      assert.equal(
        pdf.toString("latin1").match(/\/Type\s*\/Page\b/g).length,
        1,
      );
      await offline.screenshot({ path: dir + "print.png", fullPage: true });
    }
    assert.equal(remote, 0);
    assert.deepEqual(errors, []);
    console.log(engine, width, "OK");
    await ctx.close();
  }
} finally {
  await browser.close();
}
