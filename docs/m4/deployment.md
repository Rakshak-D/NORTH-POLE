# Public release checklist

**Status: not deployed.** Nothing was pushed, deployed or changed on any account.

## Capacity, the real limit

Groq’s [rate limit page](https://console.groq.com/docs/rate-limits) lists 30 requests and 8,000 tokens a minute, 1,000 requests and 200,000 tokens a day, for each of `openai/gpt-oss-120b`, `openai/gpt-oss-20b` and `qwen/qwen3.8-27b`. Limits apply to the whole organization. The trial key reported the same minute limits, and hit the 200,000 daily limit on gpt-oss-120b during this review.

A letter used about 4,000 to 7,500 tokens in trials. So:

- M3 used one model: roughly 40 letters a day, and one letter could use most of a minute’s allowance.
- M4 spreads work over three: very roughly 100 letters a day and four a minute. This is arithmetic, not a load test.

When every model is spent for longer than 45 seconds, visitors are told the post room is full and offered a labelled recording. **If judging traffic could pass about 80 letters a day, raise the Groq plan before launch.** Testing on the same key uses the same allowance.

## Steps once release is authorized

1. Deploy branch `m4/review` to a protected Vercel preview. Node 24, Next.js preset. Upload no `.env` files.
2. Set `AI_PROVIDER=groq` and `GROQ_API_KEY`, marked sensitive. `GROQ_MODEL` is no longer read and can be removed.
3. Add a Firewall rule with condition `@vercel/firewall` and rate limit ID `north-pole-letters`. Start with 3 letters per IP per 60 seconds. The M3 advice of one a minute would block anyone who adds a PS. Judges sharing an office network share an IP, so raise it if needed.
4. If the rule is missing the app answers 503 and spends nothing. Test that once, then test that the limit returns 429.
5. Confirm the plan allows the 120-second function the route asks for.
6. Send one letter on desktop and one on a phone. Check that tags arrive one by one, which proves streaming works through the host.
7. Open the final URL in a private window to confirm that judges need no account.

## What was not tested

A public host, the real firewall rule, streaming through Vercel and traffic from more than four letters at once.
