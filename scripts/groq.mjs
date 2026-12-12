// Explicit hosted smoke test. Only fictional data is used. Never print provider error bodies.
import { loadEnvFile } from "node:process";
import { existsSync } from "node:fs";
if (existsSync(".env.local")) loadEnvFile(".env.local");
if (!process.env.GROQ_API_KEY || !process.env.GROQ_MODEL) {
  console.error("BLOCKED: GROQ_API_KEY and GROQ_MODEL are required.");
  process.exitCode = 1;
} else {
  process.env.AI_PROVIDER = "groq";
  const { run } = await import("../lib/workshop.ts");
  const { examples } = await import("../lib/letter.ts");
  const start = Date.now();
  try {
    const { tags, verdict, notes } = await run(
      examples[0],
      () => {},
      AbortSignal.timeout(110000),
    );
    if (
      !tags.some((t) => t.id === verdict.pick && !t.stamp) ||
      !notes.some((n) => n.question === verdict.weighed)
    )
      throw Error();
    console.log("Groq live workflow passed", Date.now() - start, "ms");
  } catch {
    console.error(
      "Groq check failed. Check model access, quota and structured output compatibility.",
    );
    process.exitCode = 1;
  }
}
