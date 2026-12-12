import { letter } from "../../../lib/letter";
import { run, Problem } from "../../../lib/workshop";
export const maxDuration = 120;
export async function POST(req: Request) {
  if (
    !req.headers.get("content-type")?.startsWith("application/json") ||
    Number(req.headers.get("content-length")) > 4096
  )
    return new Response(null, { status: 400 });
  const parsed = letter.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return new Response(null, { status: 400 });
  const abort = new AbortController();
  const signal = AbortSignal.any([
    abort.signal,
    req.signal,
    AbortSignal.timeout(110000),
  ]);
  const stream = new ReadableStream({
    async start(controller) {
      const send = (value: unknown) => {
        if (!abort.signal.aborted)
          controller.enqueue(
            new TextEncoder().encode(JSON.stringify(value) + "\n"),
          );
      };
      try {
        await run(parsed.data, send, signal);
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
