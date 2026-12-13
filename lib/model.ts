import { z } from "zod";
import { getVercelOidcTokenSync } from "@vercel/oidc";
import { setTimeout as pause } from "node:timers/promises";
import type { Message } from "./voices.ts";
export class Problem extends Error {}
export function gatewayIdentity() {
  try {
    return getVercelOidcTokenSync();
  } catch {
    return undefined;
  }
}
const bad = "The workshop received an unreadable reply. Please try again.";
const busy = "The post room is full. Wait a minute, then resend your letter.";
// A daily allowance refills over hours, so a minute would be a false promise.
const spent =
  "The elves have answered every letter they can for now. Yours is safe. Try again later.";

// Groq meters each model separately. Work starts on the model that does it
// best and moves to another model's allowance when that one is spent. The
// provider's own counters are shared by every server instance, so nothing here
// depends on memory inside one process.
const deep = "openai/gpt-oss-120b";
const lively = "qwen/qwen3.8-27b";
const spare = "openai/gpt-oss-20b";
export const routes = {
  deep: [deep, lively, spare],
  lively: [lively, deep, spare],
};
const tries = 4;
const patience = 45_000;

// Send only the structural subset strict mode accepts. Zod enforces the rest.
function structure(schema: z.ZodType) {
  return JSON.parse(
    JSON.stringify(
      z.toJSONSchema(schema, { target: "draft-7", io: "input" }),
      (key, v) =>
        ["$schema", "minLength", "maxLength", "minItems", "maxItems"].includes(
          key,
        )
          ? undefined
          : v?.type === "object"
            ? { ...v, additionalProperties: false }
            : v,
    ),
  );
}
function request(
  model: string,
  cloud: boolean,
  messages: Message[],
  schema: z.ZodType,
) {
  if (!cloud)
    return {
      model,
      messages,
      stream: false,
      think: false,
      format: structure(schema),
      options: { temperature: 0.7, num_predict: 900 },
    };
  // Qwen broke strict decoding in trials and parsed reliably in JSON mode.
  const qwen = model === lively;
  return {
    model,
    messages,
    stream: false,
    temperature: 0.7,
    max_completion_tokens: 1800,
    reasoning_effort: qwen ? "none" : "low",
    response_format: qwen
      ? { type: "json_object" }
      : {
          type: "json_schema",
          json_schema: {
            name: "workshop",
            strict: true,
            schema: structure(schema),
          },
        },
  };
}
// One shared ledger per letter. The first readings stay parallel. Recovery
// is single-file so siblings see updated cooldowns before trying again.
export function inferenceLedger() {
  return {
    remaining: 10,
    cooldown: new Map<string, number>(),
    queue: Promise.resolve(),
    fallback: false,
  };
}

export function retryDelay(header: string | null, now = Date.now()) {
  if (!header?.trim()) return 5000;
  const value = header.trim();
  const ms = /^\d+(\.\d+)?$/.test(value)
    ? Number(value) * 1000
    : /^[A-Z][a-z]{2},/.test(value)
      ? Date.parse(value) - now
      : NaN;
  return Number.isFinite(ms) ? Math.max(500, ms) : 5000;
}

const endpoints = {
  gateway: "https://ai-gateway.vercel.sh/v1/chat/completions",
  groq: "https://api.groq.com/openai/v1/chat/completions",
  ollama: "http://127.0.0.1:11434/api/chat",
};

export async function ask<T extends z.ZodType>(
  messages: Message[],
  schema: T,
  signal: AbortSignal,
  {
    ledger = inferenceLedger(),
    route = "deep" as keyof typeof routes,
    // Lapses worth another try, though not worth failing a whole letter over.
    lapse = (() => false) as (value: z.output<T>) => boolean,
    onWait = (() => {}) as (seconds: number) => void,
  } = {},
): Promise<z.output<T>> {
  const primary = process.env.AI_PROVIDER || "ollama";
  const groq = process.env.GROQ_API_KEY;
  const oidc = primary === "gateway" ? gatewayIdentity() : undefined;
  if (
    !["gateway", "groq", "ollama"].includes(primary) ||
    (primary === "gateway" && !oidc) ||
    (primary === "groq" && !groq)
  )
    throw new Problem(
      "The workshop needs its server AI settings. Please try later.",
    );
  const cloud = primary !== "ollama";
  const duration = cloud ? patience : 60000;
  const deadline = Date.now() + duration;
  const stage = AbortSignal.any([signal, AbortSignal.timeout(duration)]);
  let failure = bad;
  let rotation = 0;
  for (let attempt = 0; attempt < tries; attempt++) {
    let unlock: (() => void) | undefined;
    if (attempt || ledger.fallback) {
      const previous = ledger.queue;
      const turn = new Promise<void>((resolve) => {
        unlock = resolve;
      });
      ledger.queue = previous.then(() => turn);
      try {
        await new Promise<void>((resolve, reject) => {
          stage.throwIfAborted();
          const stop = () => reject(stage.reason);
          stage.addEventListener("abort", stop, { once: true });
          void previous.then(() => {
            stage.removeEventListener("abort", stop);
            resolve();
          });
        });
      } catch {
        unlock?.();
        signal.throwIfAborted();
        throw new Problem(busy);
      }
    }
    try {
      signal.throwIfAborted();
      const gateway = primary === "gateway" && !ledger.fallback;
      const provider = gateway ? "gateway" : cloud ? "groq" : "ollama";
      const models = gateway
        ? route === "deep"
          ? [deep, spare]
          : [spare, deep]
        : cloud
          ? routes[route]
          : [process.env.OLLAMA_MODEL || "gemma4:e2b"];
      const ordered = models.map(
        (_, i) => models[(i + rotation) % models.length],
      );
      const key = (m: string) => provider + ":" + m;
      const free = (m: string) => ledger.cooldown.get(key(m)) ?? 0;
      const model =
        ordered.find((m) => free(m) <= Date.now()) ??
        ordered.reduce((a, b) => (free(a) < free(b) ? a : b));
      const wait = free(model) - Date.now();
      if (!ledger.remaining || Date.now() + Math.max(0, wait) >= deadline)
        throw new Problem(wait > 75000 ? spent : busy);
      if (wait > 0) {
        onWait(Math.ceil(wait / 1000));
        await pause(wait, null, { signal: stage });
      }
      const left = deadline - Date.now();
      if (left <= 0) throw new Problem(busy);
      ledger.remaining--;
      const res = await fetch(endpoints[provider], {
        method: "POST",
        redirect: "error",
        cache: "no-store",
        headers: {
          "Content-Type": "application/json",
          ...(cloud
            ? { Authorization: "Bearer " + (gateway ? oidc : groq) }
            : {}),
        },
        signal: AbortSignal.any([
          stage,
          AbortSignal.timeout(Math.min(left, cloud ? 20000 : 60000)),
        ]),
        body: JSON.stringify(request(model, cloud, messages, schema)),
      });
      if (!res.ok) {
        void res.body?.cancel().catch(() => {});
        const status = res.status;
        if (
          status === 429 ||
          status === 402 ||
          status === 404 ||
          status >= 500
        ) {
          const delay =
            status === 402 || status === 404
              ? Infinity
              : retryDelay(res.headers.get("retry-after"));
          const until = Date.now() + delay;
          for (const m of gateway && status !== 404 ? models : [model])
            ledger.cooldown.set(key(m), Math.max(free(m), until));
          if (gateway && groq && status !== 404) ledger.fallback = true;
          failure = delay > 75000 ? spent : busy;
          continue;
        }
        throw new Problem(
          "The AI workshop is unavailable. Keep your letter and try again later.",
        );
      }
      const data = await res.json();
      const value = schema.parse(
        JSON.parse(
          cloud ? data.choices[0].message.content : data.message.content,
          // "L1 Dax is new in town" is a fine way to cite L1.
          (key, v) =>
            key === "evidence" ? (/^L\d+/.exec(String(v))?.[0] ?? v) : v,
        ),
      );
      if (attempt < tries - 1 && lapse(value)) throw new Error("lapse");
      return value;
    } catch (e) {
      signal.throwIfAborted();
      if (e instanceof Problem) throw e;
      failure =
        e instanceof Error && e.name === "TimeoutError"
          ? "The AI took too long. Your letter is safe. Please resend."
          : e instanceof TypeError && /fetch/i.test(e.message)
            ? "Cannot reach the model. Check your AI connection and retry."
            : bad;
      if (
        primary === "gateway" &&
        groq &&
        e instanceof Error &&
        (e.name === "TimeoutError" ||
          (e instanceof TypeError && /fetch/i.test(e.message)))
      )
        ledger.fallback = true;
      rotation++;
    } finally {
      unlock?.();
    }
  }
  throw new Problem(failure);
}
