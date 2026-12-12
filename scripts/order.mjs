// Isolate the live final call by replaying earlier, valid records in memory.
// Reverse only the candidate list and its opaque codes in the hosted request.
import { run } from "../lib/workshop.ts";
import { readFileSync, writeFileSync } from "node:fs";
import assert from "node:assert/strict";
process.loadEnvFile(".env.local");
assert.equal(process.env.AI_PROVIDER, "groq");
const send = globalThis.fetch;
const rows = JSON.parse(readFileSync("docs/m3/groq.json", "utf8"));
const results = [];
try {
  for (const index of [0, 1, 6]) {
    const { events, input } = rows[index];
    const tags = ["Bramble", "Merry", "Pip"].map(
      (id) => events.find((e) => e.tag?.id === id).tag,
    );
    assert(tags.every((t) => !t.stamp));
    const notes = events.find((e) => e.notes).notes;
    const recorded = [
      ...tags.map(({ gift, why, price, currency, clause: evidence }) => ({
        gift,
        why,
        price,
        currency,
        evidence,
      })),
      Object.fromEntries(
        tags.map(({ id }, i) => {
          const { question, answer, evidence } = notes.find(
            (n) => n.target === id,
          );
          return [
            "G" + (i + 1),
            { question, answer, evidence: evidence.split(" ")[0] },
          ];
        }),
      ),
    ];
    let decision,
      ordered,
      attempts = 0;
    globalThis.fetch = async (url, options) => {
      if (recorded.length)
        return Response.json({
          choices: [{ message: { content: JSON.stringify(recorded.shift()) } }],
        });
      const payload = JSON.parse(options.body);
      const msg = payload.messages[1];
      const end = msg.content.indexOf(" As Santa pick");
      assert(end > 0);
      const state = JSON.parse(msg.content.slice(0, end));
      ordered = state.entries
        .reverse()
        .map((e, i) => ({ ...e, id: "G" + (i + 1) }));
      msg.content =
        JSON.stringify({ ...state, entries: ordered }) + msg.content.slice(end);
      attempts++;
      const res = await send(url, {
        ...options,
        body: JSON.stringify(payload),
      });
      if (res.ok)
        decision = JSON.parse(
          (await res.clone().json()).choices[0].message.content,
        );
      return res;
    };
    let ok = true;
    try {
      await run(input, () => {}, AbortSignal.timeout(45000));
    } catch {
      ok = false;
    }
    // run's local mapping expects the original order. Decode the changed experiment here instead.
    const original = events.at(-1).verdict.pick;
    const reversed = ok
      ? tags.find(
          (t) => t.gift === ordered.find((e) => e.id === decision.pick).gift,
        ).id
      : null;
    results.push({
      index,
      original,
      reversed,
      attempts,
      order: ordered?.map((e) => e.gift),
      decision: ok ? decision : null,
    });
    console.log(index, original, reversed, attempts);
    writeFileSync(
      "docs/m3/order.json",
      JSON.stringify(results, null, 2) + "\n",
    );
  }
} finally {
  globalThis.fetch = send;
}
