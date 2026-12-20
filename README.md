# North Pole

**3rd place · [AI Sprouts Winter Hackathon](https://devpost.com/software/north-pole-7928tg)**

[Try Gift Foundry](https://north-pole-gift-foundry.vercel.app/) · [Architecture and design](DESIGN.md) · [Credits and licenses](docs/credits.md)

Write Santa a letter about a fictional recipient, set a budget, and watch three AI elves debate what to give them. Bramble makes the practical case, Merry looks for a personal connection, and Pip argues for a surprise. Each elf quotes the letter to defend a suggestion. Pick your favorite before you break the seal to see Santa’s verdict.

## Try it

1. Borrow a sample letter or write your own using fictional details. Choose a currency and budget. Prices are estimates.
2. Select **Also wrap a playable gift** if you want a story to share. Send the letter, then read the debate at your own pace or play it back.
3. Once Santa decides, open the optional parcel, review both story paths, and add a personal note. Save the HTML file before leaving the letter. The recipient can play offline or print three envelopes and an answer slip.

If live inference is unavailable, you can watch a clearly labeled recording of an earlier debate. The app has no accounts or saved letter history. Live requests send the letter to the configured inference providers. Your personal note stays in the browser until you save or print the gift.

## How it works

The Next.js application streams the debate as newline-delimited JSON. Three proposals run concurrently. The server checks quoted passages against the letter and validates prices and eligibility before Santa chooses. Your prediction has no effect on the result.

The verdict arrives before the optional story. Story generation uses only the time and model calls left in the request budget, so a failed story still leaves the decision available.

- [Workshop route](app/api/workshop/route.ts) handles the response stream.
- [Council logic](lib/workshop.ts) coordinates proposals, challenges, and the verdict.
- [Model client](lib/model.ts) manages providers, timeouts, and retries.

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
