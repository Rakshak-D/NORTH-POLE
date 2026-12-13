import { admit } from "../../../lib/admission";
import { run, Problem } from "../../../lib/workshop";
import { inspiration } from "../../../lib/adventure";
import { compose } from "../../../lib/foundry";
import { inferenceLedger } from "../../../lib/model";
export const maxDuration = 120;
export async function POST(req: Request) {
  const submission = await admit(req);
  if (submission instanceof Response) return submission;
  const { makeGift, ...input } = submission;
  const abort = new AbortController();
  const signal = AbortSignal.any([
    abort.signal,
    req.signal,
    AbortSignal.timeout(110000),
  ]);
  const stream = new ReadableStream({
    start(controller) {
      void (async () => {
        const send = (value: unknown) => {
          if (!abort.signal.aborted)
            controller.enqueue(
              new TextEncoder().encode(JSON.stringify(value) + "\n"),
            );
        };
        try {
          const ledger = inferenceLedger();
          // run emits Santa’s validated verdict before it resolves. No optional
          // work can compete with the proposals, objections or judgment.
          const { verdict, tags, notes } = await run(
            input,
            send,
            signal,
            ledger,
          );
          if (makeGift && !req.signal.aborted && !abort.signal.aborted) {
            const tag = tags.find((t) => t.id === verdict.pick);
            const note = notes.find((n) => n.target === verdict.pick);
            let story = null;
            if (tag && note && ledger.remaining && !signal.aborted) {
              try {
                story = await compose(
                  inspiration(input, tag, note),
                  ledger,
                  signal,
                );
              } catch {
                // Santa's reply is complete even on provider failure or deadline.
              }
            }
            if (!req.signal.aborted)
              send({ story: signal.aborted ? null : story });
          }
        } catch (e) {
          send({
            error:
              e instanceof Problem
                ? e.message
                : "The workshop paused. Please try again.",
          });
        } finally {
          if (!abort.signal.aborted) controller.close();
          abort.abort();
        }
      })();
    },
    cancel() {
      abort.abort();
    },
  });
  return new Response(stream, {
    headers: {
      "Content-Type": "application/x-ndjson",
      "Cache-Control": "no-store",
    },
  });
}
