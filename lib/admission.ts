import { checkRateLimit } from "@vercel/firewall";
import { letter } from "./letter";
import { z } from "zod";
import { gatewayIdentity } from "./model";
const submission = letter.extend({ makeGift: z.boolean().optional() });
export async function admit(req: Request) {
  const reject = (status: number) =>
    new Response(null, {
      status,
      headers: status === 429 ? { "Retry-After": "60" } : {},
    });
  const origin = req.headers.get("origin");
  const host = req.headers.get("host") ?? new URL(req.url).host;
  if (req.headers.get("sec-fetch-site") === "cross-site") return reject(403);
  if (origin) {
    try {
      if (new URL(origin).host !== host) return reject(403);
    } catch {
      return reject(403);
    }
  }
  // No public fallback to an unmetered instance when deployment variables are missing.
  if (
    process.env.VERCEL !== "1" &&
    !/^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(host)
  )
    return reject(503);
  if (
    req.headers.get("content-type")?.split(";")[0].trim() !== "application/json"
  )
    return reject(415);
  if (Number(req.headers.get("content-length")) > 4096) return reject(413);
  if (process.env.VERCEL === "1") {
    const provider = process.env.AI_PROVIDER;
    if (
      !(provider === "gateway" && gatewayIdentity()) &&
      !(provider === "groq" && process.env.GROQ_API_KEY)
    )
      return reject(503);
    try {
      const gate = await checkRateLimit("north-pole-letters", {
        request: req,
        timeout: 2500,
      });
      if (gate.rateLimited) return reject(429);
      if (gate.error) return reject(503);
    } catch {
      return reject(503);
    }
  }
  if (!req.body) return reject(400);
  const reader = req.body.getReader();
  const data = new Uint8Array(4096);
  let size = 0;
  let timedOut = false;
  const timer = setTimeout(() => {
    timedOut = true;
    void reader.cancel().catch(() => {});
  }, 8000);
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      if (size + value.byteLength > data.length) {
        void reader.cancel().catch(() => {});
        return reject(413);
      }
      data.set(value, size);
      size += value.length;
    }
    if (timedOut) return reject(408);
    if (new URL(req.url).searchParams.has("gift")) return reject(400);
    const parsed = submission.safeParse(
      JSON.parse(
        new TextDecoder("utf-8", { fatal: true }).decode(
          data.subarray(0, size),
        ),
      ),
    );
    return parsed.success ? parsed.data : reject(400);
  } catch {
    return reject(400);
  } finally {
    clearTimeout(timer);
  }
}
