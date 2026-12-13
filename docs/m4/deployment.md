# Public release checklist

**Status: not deployed.** Nothing was pushed, deployed or changed on any account.

## Capacity, the real limit

Groq’s [rate limit page](https://console.groq.com/docs/rate-limits) lists 30 requests and 8,000 tokens a minute, 1,000 requests and 200,000 tokens a day, for each of `openai/gpt-oss-120b`, `openai/gpt-oss-20b` and `qwen/qwen3.8-27b`. Limits apply to the whole organization. The trial key reported the same minute limits, and hit the 200,000 daily limit on gpt-oss-120b during this review.

A letter used about 4,000 to 7,500 tokens in trials. So:

- M3 used one model: roughly 40 letters a day, and one letter could use most of a minute’s allowance.
- M4 spreads work over three: very roughly 100 letters a day and four a minute. This is arithmetic, not a load test.

**This ceiling was reached during the review.** At about 10:15 on 13 December all three daily allowances were spent, mostly by testing. Five of 14 evaluation letters and all four letters in the crowd test failed. The provider’s messages imply a steady refill of about 8,300 tokens an hour per model, so the key recovers through the day if nobody uses it.

**Raise the Groq plan before judges get the link.** On the free allowance a busy hour can close the workshop for everyone. If that is not possible, launch with a key that has not been used for testing and expect roughly 100 letters a day at best.

When the wait is over 45 seconds, visitors get an honest message and a button for a labelled recording.

## Steps once release is authorized

1. Deploy branch `release/m4` to a protected Vercel preview. Node 24, Next.js preset. `.vercelignore` uploads only the application, because the captures exceed the 100 MB limit for Hobby uploads and no `.env` file may leave this machine.
   Turn on **Protection Bypass for Automation** and automatic system environment variables first. Vercel’s [SDK guide](https://vercel.com/docs/vercel-firewall/vercel-waf/rate-limiting-sdk) requires both on a preview. Without them the firewall check fails and every letter gets a 503.
2. Set `AI_PROVIDER=groq` and `GROQ_API_KEY`, marked sensitive. `GROQ_MODEL` is no longer read and can be removed.
3. Add a Firewall rule with condition `@vercel/firewall` and rate limit ID `north-pole-letters`. Start with 10 letters per IP per 10 minutes, the longest window Vercel documents for [Hobby and Pro](https://vercel.com/docs/vercel-firewall/vercel-waf/rate-limiting). The M3 advice of one a minute would block anyone who adds a PS. This slows one visitor down but does not protect the daily allowance. Only a higher Groq plan does that.
4. If the rule is missing the app answers 503 and spends nothing. Test that once, then test that the limit returns 429.
5. The route asks for 120 seconds. Vercel documents a 300-second maximum on [Hobby](https://vercel.com/docs/functions/configuring-functions/duration).
6. Send one letter on desktop and one on a phone. Check that tags arrive one by one, which proves streaming works through the host.
7. Open the final URL in a private window to confirm that judges need no account.

## What was not tested

A public host, the real firewall rule, streaming through Vercel, and several letters at once with allowance available.
