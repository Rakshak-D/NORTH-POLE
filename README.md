# NORTH POLE
Three elves. One letter. One verdict.

Write about an imaginary recipient or choose Jun, Noor or Bea. Set a budget and send the letter. Read each tag, inspect its underlined evidence and follow the exchanges. Break Santa’s seal and add another constraint to try again. All prices are estimates. No purchases, retailer lookup, login or saved letters.

## Local setup

Use Node 24 and npm. On a fresh checkout run `npm ci`. The default provider is a running Ollama installation with gemma4:e2b on loopback port 11434. For hosted inference, use a private .env.local with AI_PROVIDER set to groq, GROQ_MODEL set to openai/gpt-oss-20b and GROQ_API_KEY entered privately. Restart after changes. Never use NEXT_PUBLIC variables for secrets. Hosted inference sends fictional text to Groq. See the [deployment checklist and data flow](docs/m3/deployment.md) before any public use.

Run `npm run dev` and open http://localhost:3000. To reproduce the production review run `npm run build` then `npm start -- -H 127.0.0.1 -p 3198` and open http://127.0.0.1:3198.

## Final checks

- Run `npm test` for deterministic unit tests and `npm run verify` for an offline check of the included hosted records. Node 24 may warn that it detected ES modules while loading TypeScript.
- `npm run hosted` uses the private Groq settings for a single smoke test. `npm run evaluate` consumes quota for seven live letters and overwrites docs/m3/groq.json. `node scripts/final.mjs --parallel` tests two concurrent workflows. The order probe replays recorded proposals and debates, using Groq only for the final decisions.
- `npm run browser` requires installed Chrome, Playwright FFmpeg and the production review URL above or APP_URL. It replaces output/playwright/m3 evidence. `node scripts/check-ui.mjs` tests the form, a simulated 429 and a labelled M1 rejection replay. `node scripts/stream.mjs` uses loopback port 3198 for production HTTP checks and a live letter.
- Preserve the shipped evidence before rerunning. Allow a minute between provider checks. Use only made-up recipients.
- [M3 release report](docs/M3.md) · [Devpost story](docs/m3/devpost.md) · [Demo](docs/m3/demo.md) · [Credits](docs/credits.md) · [Design](DESIGN.md)

The repository retains M1 at m1-recovery and M2 at m2-recovery. No automatic public release.
