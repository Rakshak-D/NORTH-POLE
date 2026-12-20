# NORTH POLE

[Open the post office](https://north-pole-dusky.vercel.app)

Write Santa a letter about a fictional recipient and set a budget. Bramble looks for something useful, Merry looks for a personal connection and Pip takes a chance on the unexpected. Each proposes a gift, quotes the letter and faces a challenge from a rival.

Read at your own pace or play the debate. Back a gift before breaking the seal to see Santa’s decision. A postscript starts another request. Prices are estimates. When inference is unavailable, the labelled replay shows a saved example.

## Release and local candidate

The public application above corresponds to the `m8-production` tag. Its recorded council is a replay of a previous inference run.

The isolated Gift Foundry candidate adds an optional printable story. Check the box before sending a letter. Santa's choice arrives first. If the story succeeds, open the parcel, review both paths and add a personal note before wrapping. Save the HTML before leaving the letter. The recipient can play offline or print the envelopes and a keepsake. The note stays in the browser until you save or print.

## Local development

Use Node.js 24 and npm. Run `npm ci`, copy `.env.example` to `.env.local` and choose a provider. For local inference, set `AI_PROVIDER=ollama` and install the configured model in Ollama. For Groq, set `AI_PROVIDER=groq` and supply your own private key. Run `npm run dev` and open http://localhost:3000.

Use fictional details only. A live letter is sent to the configured inference providers. The app has no account or saved letter history.

## Verification

- `npm test` runs unit and contract tests. `npm run verify` checks stored trials and the shipped recording offline.
- For the candidate, set `APP_URL` to the local server and run `node scripts/story-stream.mjs` and `node scripts/story.mjs`. Both use mocked streams. The latter also checks the downloaded file offline and accepts `ENGINE=chromium`, `firefox` or `webkit`.
- Run `npx tsc --noEmit`, then `npm run build -- --webpack` and `npm start -- -p 3380`.
- Install Chrome and run `npx playwright install firefox webkit`. In another shell run `npm run browser` for Chrome, then repeat with the environment variable `ENGINE` set to `firefox` and `webkit`. The suite uses simulated streams and the real recorded fixture. Set `AXE_PATH` to a local axe.min.js to include accessibility checks in Chrome. Output goes to `output/browser/`.
- `npm run hosted` runs a single direct Groq trial. `npm run evaluate` runs a batch. Both consume provider quota. `scripts/stream.mjs` also submits a live letter to APP_URL (default http://127.0.0.1:3000).

## Deployment

Use the Next.js preset on Vercel. Enable OIDC, set server-only `AI_PROVIDER=gateway` and configure `GROQ_API_KEY` for fallback. Never paste an OIDC token into the repository. Configure the `north-pole-letters` firewall rule for ten requests per IP per 600 seconds. Verify the Gateway project cap and automatic reload settings separately.

Stage with `vercel deploy --prod --skip-domain` on the linked project. Check the protected URL and confirm the current domain is unchanged. Promote the tested deployment with `vercel promote <deployment-url>`. Keep the previous production deployment available for rollback.

[Architecture and design](DESIGN.md) · [Credits and licenses](docs/credits.md)
