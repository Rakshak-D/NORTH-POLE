// Exercise delayed and truncated responses without contacting an inference provider.
import { chromium } from "playwright";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const fixture = JSON.parse(readFileSync("public/recorded.json"));
const browser = await chromium.launch({ channel: "chrome" });
try {
  const p = await browser.newPage({
    reducedMotion: "reduce",
    viewport: { width: 390, height: 844 },
  });
  p.setDefaultTimeout(18000);
  const errors = [];
  p.on("pageerror", (e) => errors.push(String(e)));
  await p.route("**/api/workshop**", (r) => r.abort());
  await p.addInitScript((events) => {
    const original = window.fetch;
    window.requests = [];
    window.fetch = (url, options) => {
      if (url !== "/api/workshop") return original(url, options);
      const data = JSON.parse(options.body);
      window.requests.push(data);
      window.active = options.signal;
      return Promise.resolve(
        new Response(
          new ReadableStream({
            start(ctrl) {
              const send = (row) =>
                ctrl.enqueue(
                  new TextEncoder().encode(JSON.stringify(row) + "\n"),
                );
              for (const event of events) send(event);
              window.endStory = (mode) => {
                if (mode === "drop") ctrl.error(Error("lost connection"));
                else {
                  if (mode === "bad") send({ story: { title: "<script>" } });
                  if (mode === "failure") send({ story: null });
                  ctrl.close();
                }
              };
              if (!data.makeGift) ctrl.close();
            },
          }),
        ),
      );
    };
  }, fixture.events);
  await p.goto(process.env.APP_URL || "http://127.0.0.1:3418");
  await p.locator("[data-warm]").waitFor();
  const click = (name) => p.getByRole("button", { name, exact: true }).click();
  let n = 0;
  for (const mode of [
    "normal",
    "eof",
    "bad",
    "failure",
    "drop",
    "reset",
    "normal",
  ]) {
    await p.locator("textarea").fill(fixture.input.text);
    await p.locator("#amount").fill(fixture.input.budget);
    const opt = p.getByRole("checkbox");
    assert.equal(await opt.isChecked(), false);
    if (mode !== "normal") await opt.check();
    await p.locator("form").evaluate((form) => {
      form.requestSubmit();
      form.requestSubmit();
    });
    await click("Break Santa’s seal");
    await p.locator(".reply").waitFor();
    const req = await p.evaluate(() => window.requests);
    assert.equal(req.length, ++n);
    assert.equal(req.at(-1).makeGift, mode === "normal" ? undefined : true);
    if (mode === "normal")
      assert.equal(await p.locator(".gift-status,.make-gift").count(), 0);
    else {
      await p.getByText(/Writing your three envelopes/).waitFor();
      if (mode === "reset") {
        await click("New letter");
        assert.ok(await p.evaluate(() => window.active.aborted));
        await p.evaluate(() => window.endStory("failure"));
        await p.waitForTimeout(180);
        assert.equal(await p.locator(".gift-status,.make-gift").count(), 0);
        continue;
      }
      await p.evaluate((m) => window.endStory(m), mode);
      await p.getByText(/Story gift unavailable/).waitFor();
      assert.equal(await p.locator(".make-gift").count(), 0);
    }
    const reply = await p.locator(".reply").textContent();
    assert.ok(
      reply.includes(fixture.events.find((e) => e.verdict).verdict.reason),
    );
    await click("New letter");
  }
  assert.deepEqual(errors, []);
  console.log(
    "PASS normal, double submission, delayed verdict companion, EOF, malformed, failed, interrupted, reset while pending, clean next council",
  );
} finally {
  await browser.close();
}
