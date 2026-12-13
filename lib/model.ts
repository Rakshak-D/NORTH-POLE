import { z } from "zod";
import { setTimeout as pause } from "node:timers/promises";
import type { Message } from "./voices.ts";
export class Problem extends Error {}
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
export async function ask<T extends z.ZodType>(
  messages: Message[],
  schema: T,
  signal: AbortSignal,
  {
    route = "deep" as keyof typeof routes,
    // Lapses worth another try, though not worth failing a whole letter over.
    lapse = (() => false) as (value: z.output<T>) => boolean,
    onWait = (() => {}) as (seconds: number) => void,
  } = {},
): Promise<z.output<T>> {
  const cloud = process.env.AI_PROVIDER === "groq";
  if (
    (cloud && !process.env.GROQ_API_KEY) ||
    (!cloud && process.env.AI_PROVIDER && process.env.AI_PROVIDER !== "ollama")
  )
    throw new Problem(
      "The workshop needs its server AI settings. Please try later.",
    );
  let models = cloud
    ? [...routes[route]]
    : [process.env.OLLAMA_MODEL || "gemma4:e2b"];
  const ready = new Map<string, number>();
  const giveUp = Date.now() + patience;
  let failure = bad;
  for (let attempt = 0; attempt < tries;) {
    if (!models.length)
      throw new Problem(
        "The AI workshop is unavailable. Keep your letter and try again later.",
      );
    const free = (m: string) => ready.get(m) ?? 0;
    const model =
      models.find((m) => free(m) <= Date.now()) ??
      models.reduce((a, b) => (free(b) < free(a) ? b : a));
    const wait = free(model) - Date.now();
    if (wait > 0) {
      if (Date.now() + wait > giveUp)
        throw new Problem(wait > 75_000 ? spent : busy);
      onWait(Math.ceil(wait / 1000));
      // A little spread keeps waiting letters from all returning together.
      await pause(wait + Math.random() * 400, null, { signal });
    }
    try {
      const res = await fetch(
        cloud
          ? "https://api.groq.com/openai/v1/chat/completions"
          : "http://127.0.0.1:11434/api/chat",
        {
          method: "POST",
          redirect: "error",
          cache: "no-store",
          headers: {
            "Content-Type": "application/json",
            ...(cloud
              ? { Authorization: "Bearer " + process.env.GROQ_API_KEY }
              : {}),
          },
          signal: AbortSignal.any([
            signal,
            AbortSignal.timeout(cloud ? 20_000 : 60_000),
          ]),
          body: JSON.stringify(request(model, cloud, messages, schema)),
        },
      );
      if (res.status === 429) {
        const seconds = Number(res.headers.get("retry-after"));
        ready.set(
          model,
          Date.now() + 1000 * (seconds >= 0 ? Math.max(seconds, 0.5) : 5),
        );
        continue;
      }
      if (res.status === 401 || res.status === 403)
        throw new Problem(
          "The AI workshop is unavailable. Keep your letter and try again later.",
        );
      if (res.status === 404) {
        models = models.filter((m) => m !== model);
        continue;
      }
      if (!res.ok) throw new Error("provider " + res.status);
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
      attempt++;
      // A second opinion beats asking the same model the same thing again.
      if (models.length > 1) models = [...models.slice(1), models[0]];
    }
  }
  throw new Problem(failure);
}
