# Public release checklist

**Status — public release on hold.** A read-only check found one connected Vercel team and no project matching NORTH POLE. The connector returned no billing plan field. There is no linked local project or configured Git remote. No team, deployment, project, rule or remote variable was changed.

## What was checked

The [Vercel WAF guide](https://vercel.com/docs/vercel-firewall/vercel-waf/rate-limiting) lists fixed-window rate limits on all plans, including one rate-limit rule on Hobby. This verifies feature availability at the plan-family level. Actual project capacity, available rule slots and routing are unknown. The [SDK guide](https://vercel.com/docs/vercel-firewall/vercel-waf/rate-limiting-sdk) describes regional counters. A per-IP limit cannot cap total usage from all users or regions.

The app checks the request origin, method via the POST route, JSON, body size, letter and monetary bounds. On VERCEL=1 it requires Groq and calls checkRateLimit with the incoming request, using the SDK’s default IP key and a 2500 ms timeout. Missing rule, missing IP or check failure stops inference. An exhausted limit returns HTTP 429 and a 60-second retry hint. The development path only accepts loopback hosts. Do not tunnel it publicly.

Production Chrome and direct streaming tests used a local Next.js production process with a private key. The installed SDK was exercised with simulated upstream HTTP statuses. No remote enforcement or public streaming was observed. The browser limits a request to 115 seconds. The route allows 120 seconds, the AI workflow 110 seconds and an individual call 45 seconds. Timeouts stop that request. Each call permits one retry, including short rate waits up to four seconds. Longer waits produce a visible retry message. A failure after streaming starts can be an error record under HTTP 200.

## Steps once release is authorized

1. Choose the authorized project and team. Confirm plan, available rule slot, server-side system variables, the 120-second function allowance and protected preview access. Use the reviewed commit and a clean source tree. Exclude .env files, local recordings, trial data, review ZIPs, caches and logs from the deployment upload. Keep the public art assets. Use Node 24, npm ci, npm run build and the Next.js preset.
2. In the private project environment settings set AI_PROVIDER to groq, GROQ_MODEL to openai/gpt-oss-20b and GROQ_API_KEY to the scoped Groq credential. Scope to the appropriate preview and production environments, mark secrets sensitive and redeploy after changes. No NEXT_PUBLIC prefix. Never paste secrets in a command, Git, logs or chat.
3. Configure the Firewall custom condition @vercel/firewall with rate limit ID north-pole-letters. Start with a fixed window of one letter per IP per 60 seconds and an enforced 429 response. Confirm the SDK receives the trusted edge IP. Keep missing configuration fail-closed. The lower starting threshold reflects the shared model quota.
4. Verify remaining account capacity and spend controls in the [Groq limits dashboard](https://console.groq.com/settings/limits). Seven sequential trials used roughly 4,200–5,500 tokens each including retries against an observed 8,000-token bucket. Verify an adequate shared allowance or add an enforced aggregate quota before opening public traffic. Do not assume per-IP protection covers a crowd. See [Groq limits](https://console.groq.com/docs/rate-limits) and [structured outputs](https://console.groq.com/docs/structured-outputs).
5. After deployment authorization, test a protected preview. Send one fictional letter and verify separate streamed tags, debate and verdict. Immediately send another from the same IP and verify HTTP 429 before inference. Wait through the window, then verify a successful retry. Check the missing-rule 503 in an isolated preview and restore enforcement. Repeat concurrent tests from authorized clients, inspect quota and confirm no client secrets. Verify browser cancellation and mobile layout.
6. Only after those checks and explicit publication approval, enable judge access without login. Verify the final URL in a private browser and repeat the short smoke test. Keep Devpost submission under entrant control.

## Bounded fallback

Use the loopback production app for a supervised, single-presenter demonstration. Allow a minute between letters and keep the recorded session and screenshots available. If app hosting remains blocked, the [event instructions](https://ai-sprouts-winter-hackathon.devpost.com/) allow a code link. An authorized, judge-accessible source repository would satisfy that field. The review archive alone has no public URL.
