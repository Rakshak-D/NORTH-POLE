# NORTH POLE
Three elves. One letter. One verdict.

[Open NORTH POLE](https://north-pole-dusky.vercel.app) · [Source code](https://github.com/Rakshak-D/NORTH-POLE)

Write to Santa about someone imaginary and set a budget. Bramble (practical), Merry (sentimental) and Pip (chaotic) each tie on a gift, then argue about them. Say which one you would give, break the wax seal and read Santa’s reply. Add a PS to change his mind. Prices are estimates. No shop lookup, login or saved letters.

## Run it

Node 24 and npm.

1. `npm ci`
2. Copy `.env.example` to `.env.local` and add your own Groq key. Never commit it and never use a `NEXT_PUBLIC` name.
3. `npm run dev`, then open http://localhost:3000

For the production build run `npm run build`, then `npm start -- -H 127.0.0.1 -p 3198`.

Use fictional letters only. On Vercel set `AI_PROVIDER=gateway`, enable OIDC, and configure the firewall and automation protection in [the deployment guide](docs/m4/deployment.md). The server uses Vercel-managed GPT-OSS 20B and 120B. A sensitive `GROQ_API_KEY` enables independent Groq fallback during throttling, capacity or transport failures. Local development supports `AI_PROVIDER=groq` and offline `AI_PROVIDER=ollama`.

## How a letter travels

1. `lib/admission.ts` checks origin, size, shape and the firewall limit.
2. `lib/workshop.ts` asks for three gifts in parallel, then one argument, then one verdict: five model calls when nothing needs a second try.
3. `lib/model.ts` caps each generation at four attempts and a letter at ten provider requests. All three initial readings run in parallel. Retries share cooldowns and run one at a time. Cloud stages have a 45-second deadline inside a 110-second request deadline.
4. Code, not the model, checks quotations, budget, ownership, exclusions and Santa’s eligible choices.
5. `lib/voices.ts` holds the prompts and worked examples.

## Checks

- `npm test` runs the unit tests.
- `npm run verify` rechecks the recorded runs offline.
- `npm run browser` plays the journey in installed Chrome against port 3198 or `APP_URL`. It sends live letters. `-- --only widths` uses only the recording.
- `npm run evaluate` sends 14 live letters and overwrites `docs/m4/evaluation.json`. It uses a noticeable share of a day’s free allowance.

[M4 review](docs/M4.md) · [Deployment](docs/m4/deployment.md) · [Devpost draft](docs/m4/devpost.md) · [Demo](docs/m4/demo.md) · [Credits](docs/credits.md) · [Design](DESIGN.md)

Earlier milestones are kept at the tags m1-recovery, m2-recovery and m3-recovery. `docs/m2` and `docs/m3` describe those versions. Their large screen captures are not in the public copy.
