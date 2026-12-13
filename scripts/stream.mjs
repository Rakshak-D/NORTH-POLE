import { strict as assert } from "node:assert";
import { mkdirSync, writeFileSync } from "node:fs";
import { examples } from "../lib/letter.ts";
const origin = process.env.APP_URL || "http://127.0.0.1:3000";
const post = (letter, site = origin) =>
  fetch(origin + "/api/workshop", {
    method: "POST",
    headers: { "Content-Type": "application/json", origin: site },
    body: JSON.stringify(letter),
    signal: AbortSignal.timeout(116000),
  });
assert.equal((await post(examples[0], "https://outside.example")).status, 403);
assert.equal((await post({ ...examples[0], budget: "0" })).status, 400);
assert.equal(
  (await post({ ...examples[0], text: "a".repeat(5000) })).status,
  413,
);
const input = examples[0];
const start = Date.now();
const res = await post(input);
assert.equal(res.status, 200);
assert.match(res.headers.get("Content-Type"), /application\/x-ndjson/);
assert.equal(res.headers.get("cache-control"), "no-store");
const chunks = [],
  events = [];
let text = "";
for await (const part of res.body.pipeThrough(new TextDecoderStream())) {
  text += part;
  const lines = text.split("\n");
  text = lines.pop();
  chunks.push({ ms: Date.now() - start, records: lines.length });
  events.push(...lines.map((line) => JSON.parse(line)));
}
const record = { input, events, chunks, ms: Date.now() - start };
mkdirSync("output", { recursive: true });
writeFileSync("output/stream.json", JSON.stringify(record, null, 2) + "\n");
console.log(
  "Cross-site 403, invalid 400, size 413, streamed 200 no-store",
  chunks,
);
assert.equal(events.filter((e) => e.tag).length, 3);
assert(events.at(-1).verdict);
assert(chunks.length >= 2 && chunks[0].ms < chunks.at(-1).ms);
