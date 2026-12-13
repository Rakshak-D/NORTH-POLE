# NORTH POLE
Three elves. One letter. One verdict.

Write to Santa about someone imaginary and set a budget. Bramble (practical), Merry (sentimental) and Pip (chaotic) each tie on a gift, then argue about them. Say which one you would give, break the wax seal and read Santa’s reply. Add a PS to change his mind. Prices are estimates. No shop lookup, login or saved letters.

## Run it

Node 24 and npm.

1. `npm ci`
2. Copy `.env.example` to `.env.local` and add your own Groq key. Never commit it and never use a `NEXT_PUBLIC` name.
3. `npm run dev`, then open http://localhost:3000

For the production build run `npm run build`, then `npm start -- -H 127.0.0.1 -p 3198`.

Hosted inference sends the letter to Groq, so write about made-up people. To work offline set `AI_PROVIDER=ollama`. The prompts were tuned for the hosted models and the local path was not retested in M4.

## How a letter travels

1. `lib/admission.ts` checks origin, size, shape and the firewall limit.
2. `lib/workshop.ts` asks for three gifts in parallel, then one argument, then one verdict: five model calls when nothing needs a second try.
3. `lib/model.ts` sends each call to the model that does it best and moves to another model’s allowance on a 429.
4. Code, not the model, checks quotations, budget, ownership, exclusions and Santa’s eligible choices.
5. `lib/voices.ts` holds the prompts and worked examples.

## Checks

- `npm test` runs the unit tests.
- `npm run verify` rechecks the recorded runs offline.
- `npm run browser` plays the journey in installed Chrome against port 3198 or `APP_URL`. It sends live letters. `-- --only widths` uses only the recording.
- `npm run evaluate` sends 14 live letters and overwrites `docs/m4/evaluation.json`. It uses a noticeable share of a day’s free allowance.

[M4 review](docs/M4.md) · [Deployment](docs/m4/deployment.md) · [Devpost draft](docs/m4/devpost.md) · [Demo](docs/m4/demo.md) · [Credits](docs/credits.md) · [Design](DESIGN.md)

Earlier milestones are kept at the tags m1-recovery, m2-recovery and m3-recovery. `docs/m2` and `docs/m3` describe those versions. Their large screen captures are not in the public copy.
