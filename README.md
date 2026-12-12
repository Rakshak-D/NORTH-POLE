# NORTH POLE
Three elves. One letter. One verdict.

Write about an imaginary recipient or choose Jun, Noor or Bea. Set a budget and send the letter. Read each tag, inspect its underlined evidence and follow the exchanges. Break Santa’s seal and add another constraint to try again. All prices are estimates. No purchases, retailer lookup, login or saved letters.

## Local setup

Use Node 24 and npm. On a fresh checkout run `npm ci`. The default provider is a running Ollama installation with gemma4:e2b on loopback port 11434. For hosted inference, use a private .env.local with AI_PROVIDER set to groq, GROQ_MODEL set to openai/gpt-oss-20b and GROQ_API_KEY entered privately. Restart after changes. Never use NEXT_PUBLIC variables for secrets. Hosted inference sends fictional text to Groq. See the [deployment checklist and data flow](docs/m2/deployment.md) before any public use.

Run `npm run dev` and open http://localhost:3000. To reproduce the production review run `npm run build` then `npm start -- -H 127.0.0.1 -p 3197` and open http://127.0.0.1:3197.

## Verification

- `npm test` runs deterministic tests. `npm run verify` audits the recorded trials and browser exchanges offline.
- `npm run hosted` consumes Groq quota for a live fictional letter. `npm run evaluate` always uses local Gemma for eight paired trials.
- `npm run browser` drives installed Chrome with Playwright against the production review URL or APP_URL. Recording needs Playwright FFmpeg. `node scripts/check-ui.mjs` runs keyboard, simulated limit and replay checks.
- Preserve evidence before running evaluation or browser scripts. They replace docs/m2/evaluation.json and corresponding files under output/playwright/m2. The ZIP includes selected frames and the complete recording.
- [M2 report](docs/M2.md) · [Demo](docs/m2/demo.md) · [Transcript](docs/transcript.md) · [Credits](docs/credits.md) · [Design](DESIGN.md)

The full repository retains M1 at m1-recovery and its original report under docs/M1.md.
