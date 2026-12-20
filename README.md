<p align="center">
  <a href="https://north-pole-gift-foundry.vercel.app/"><img src="docs/gift-foundry.svg" width="100%" alt="North Pole — Gift Foundry. Three elves. One letter. One gift." /></a>
</p>

<p align="center">
  <strong>Third place · <a href="https://devpost.com/software/north-pole-7928tg">AI Sprouts Winter Hackathon</a> · December 2026</strong>
</p>

<p align="center">
  <a href="https://north-pole-gift-foundry.vercel.app/"><strong>Play North Pole</strong></a> &nbsp;·&nbsp;
  <a href="#run-locally">Quick start</a> &nbsp;·&nbsp;
  <a href="DESIGN.md">Architecture</a> &nbsp;·&nbsp;
  <a href="docs/credits.md">Credits</a>
</p>

Write Santa a letter about a fictional recipient and set a budget. Three AI elves pitch different gifts, quote the letter, and challenge each other’s reasoning. Back a gift, then break the seal to see whether Santa agrees.

## Inside a debate

> My neighbour Sef feeds everyone on our street. He never sits down to eat himself. He has too many pans.

With **$40** to spend, all three elves picked out the same clue. They disagreed on what to do about it.

| Elf | Proposal | Reasoning | Estimate |
| --- | --- | --- | ---: |
| Bramble | Stainless steel lunch pail | Keep Sef’s meal warm while he serves everyone else. | $25 |
| Merry | Personalized dining stool | Give him a place to sit with his neighbors. | $35 |
| Pip | Clip-on cup holder | Let him take a sip while his hands are full. | $12 |

<details>
<summary><strong>Open Santa’s verdict</strong></summary>

Santa chose **Merry’s stool**. The other gifts made it easier for Sef to keep serving. The stool gave him a reason to stop and eat.

This example comes from the [recorded debate](public/recorded.json) on December 13, 2026. The app labels the replay when live inference is unavailable. A new run can produce different proposals.

</details>

## Send a playable gift

Select **Also wrap a playable gift** before sending the letter. Once the verdict arrives, open the parcel, review both story paths, and add a personal note. Save the HTML file before leaving the letter. The recipient can play offline or print three envelopes and an answer slip.

Use fictional details. Live requests send the letter to the configured inference providers. The app has no accounts or saved letter history. Your note stays in the browser until you save or print the gift.

## Technology and architecture

| Layer | Tools | Responsibility |
| --- | --- | --- |
| [Interface](app/page.tsx) | Next.js, React, TypeScript | Letter entry, debate playback, predictions, and gift export |
| [Streaming API](app/api/workshop/route.ts) | Next.js Route Handlers, NDJSON | Deliver proposals, challenges, and the verdict as they become available |
| [Council](lib/workshop.ts) | TypeScript, Zod | Coordinate concurrent proposals and check their structure, quoted evidence, and budget eligibility |
| [Inference](lib/model.ts) | Vercel AI Gateway, Groq, Ollama | Select the provider and manage retries and timeouts |
| [Request controls](lib/admission.ts) | Vercel Firewall | Check request origin and apply hosted rate limits |
| [Tests](scripts/browser.mjs) | Vitest, Playwright | Check contracts, browser behavior, and offline gift playback |

Santa decides independently of the visitor’s prediction. The optional story uses only the time and model calls left after the verdict, so the decision stays visible even if story generation fails.

## Run locally

Use Node.js 24 and npm. From the repository root, run `npm ci` and copy [`.env.example`](.env.example) to `.env.local`. Choose one provider.

| Provider | Configuration |
| --- | --- |
| Ollama | Set `AI_PROVIDER=ollama`. Start Ollama and run `ollama pull gemma4:e2b` or set `OLLAMA_MODEL` to an installed model. |
| Groq | Set `AI_PROVIDER=groq` and supply your own `GROQ_API_KEY` in `.env.local`. |

Run `npm run dev` and open [localhost:3000](http://localhost:3000). Keep credentials out of version control.

## Verification

Run the unit and contract tests, check stored trials and the recorded debate offline, then build and start the production server.

```sh
npm test
npm run verify
npx tsc --noEmit
npm run build -- --webpack
npm start -- -p 3380
```

### Browser tests

Install Google Chrome. In a second terminal, set `APP_URL` to `http://127.0.0.1:3380` so all suites use the server above. Use `export APP_URL=http://127.0.0.1:3380` in Bash or `$env:APP_URL = "http://127.0.0.1:3380"` in PowerShell.

```sh
npx playwright install firefox webkit
npm run browser
node scripts/story-stream.mjs
node scripts/story.mjs
```

These checks use simulated streams and recorded data. The story tests cover delayed and truncated responses and opening the saved gift offline. Repeat `npm run browser` and `node scripts/story.mjs` with `ENGINE=firefox` and `ENGINE=webkit` for cross-browser coverage. The stream test uses Chrome. Set `AXE_PATH` to a local `axe.min.js` to include accessibility checks in the Chrome browser suite. Browser reports go to `output/browser/`.

### Live evaluation

These commands consume provider quota. Run them separately from the offline checks. The first two require `AI_PROVIDER=groq` and `GROQ_API_KEY`.

| Command | Purpose |
| --- | --- |
| `npm run hosted` | Run one direct Groq trial. |
| `npm run evaluate` | Run a batch of trials. |
| `node scripts/stream.mjs` | Submit a live letter to `APP_URL` (default `http://127.0.0.1:3000`). |

## Deployment

Use the Next.js preset on Vercel. Enable OIDC and set `AI_PROVIDER=gateway` on the server. Set `GROQ_API_KEY` only if you want Groq fallback. Never commit an OIDC token.

Configure the `north-pole-letters` firewall rule for 10 requests per IP address per 600 seconds. Check the Gateway spending cap and automatic reload settings before enabling live traffic.

Stage a production build with `vercel deploy --prod --skip-domain`. Test the protected deployment and confirm the public domain still serves the current release. Promote the tested build with `vercel promote <deployment-url>` and verify the public demo. Retain a known working build for rollback.
