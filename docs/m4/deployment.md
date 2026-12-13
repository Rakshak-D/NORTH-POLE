# Protected release configuration

13 December 2026. Public release is on hold. Keep Vercel Authentication on every deployment and retain the explicit production hostname deny rule. The original production build has no AI configuration. Do not open it to visitors.

## Hosted settings

- Node 24, Next.js preset, automatic system variables, team OIDC and Protection Bypass for Automation. Use the project upload allowlist in .vercelignore. Send only the application, assets and required build inputs.
- Set AI_PROVIDER to gateway in Preview. The server uses the request identity from @vercel/oidc. No static Gateway key is required. Keep GROQ_API_KEY sensitive and server-only for independent fallback. Never use public environment variables for credentials. Never pass Groq credentials to Gateway.
- Enable the Vercel Firewall SDK rule north-pole-letters with a fixed window of 10 requests per 600 seconds and IP counting. Confirm with invalid JSON objects before live testing. Throttling returns 429. A failed firewall lookup returns 503. This regional limit cannot bound total daily usage.
- Use project-level budgets and leave auto-reload off. The verification project has a non-renewing $1 budget. This limit is independent of the smaller $0.10 verification allowance. Managed calls without a positive balance or above budget can return 402. Existing independent Groq capacity may then be used.
- On this existing project omit the API target for preview and confirm the returned deployment has no production aliases. Never assume a new project's first deployment will be a preview.

## Verification on the protected preview

Two overlapping browser submissions streamed three proposals, debate and verdict each. Bea received a reusable silicone baking mat estimated at £10 of £12. Noor received a compact planisphere estimated at ₹250 of ₹900. The final chunks arrived in 3.814 and 10.153 seconds respectively. These are examples, not typical latency estimates. Raw arguments can still make unsupported assumptions, including that Noor's room is dark. Check prices independently.

A simulated Gateway 402 exercised the fallback locally with one real Groq call. No hosted outage was induced. The earlier M4 evaluation and its depleted quota traces are Groq-only historical evidence. The evaluation script still requires direct Groq mode.

## Public release gate

Require the owner's explicit authorization, confirm current quotas, set production-only sensitive values, and deploy the reviewed code under protection. Keep production blocked while verifying the new build. Review all aliases and open only the authorized public domain. Verify unauthenticated access, streaming, rate limiting and logs before sharing the link. Keep previews protected.
