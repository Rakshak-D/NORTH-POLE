import { admit } from "../../../lib/admission";
import { run, Problem } from "../../../lib/workshop";
export const maxDuration = 120;
export async function POST(req: Request) {
  const input = await admit(req);
  if (input instanceof Response) return input;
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
          await run(input, send, signal);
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
