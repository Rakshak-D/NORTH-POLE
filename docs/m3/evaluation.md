# Final model evaluation

Seven sequential fictional letters. Groq openai/gpt-oss-20b. One run per letter, no baseline or significance claim. Startup pilots, order probes, the concurrent pair and browser checks are separate. [Raw replies and events](groq.json) · [Pilot failures](pilot.json) · [Order probe](order.json) · [Concurrency](concurrent.json) · [Offline checks](audit.txt).

## Direct measurements

- 7/7 completed, including the revised letter. Median 2.262 s from validated server workflow invocation to final response. Range 1.906–2.609 s. 37 provider calls, five per letter plus two retries. Includes validation and excludes reading time. The test harness saved structured reply content, status and token counters. It excluded credentials, request headers and model reasoning.
- Of 22 raw proposal replies including one superseded attempt, 18 had a positive decimal estimate in the requested currency at or below the cap. Two zero estimates and two currency mismatches. No over-budget amount. The superseded scraper also missed the lexical evidence check.
- Of 21 displayed proposals, 18 had valid money. Two zero prices and one wrong currency were stamped. One more gift was excluded by title. Recorded eligibility was 17/21. All 17/17 eligible proposals and 7/7 winners satisfied the monetary check. These are model estimates. Actual prices and availability remain unknown.
- All 21 exchange targets matched real rival gifts and cited a real sentence. All seven final questions matched a recorded exchange. Referential validity does not establish semantic quality.

## Human-readable audit

I read the proposals, questions, replies and decisions. These are unblinded judgments. Grounding requires a useful connection explained by the cited detail without an explicit exclusion or unsupported dependency. A zero estimate is a separate arithmetic failure. Specificity here is deliberately demanding. A question has to identify the rival gift, offer a concrete comparison or adaptation and refer to a cited detail beyond repeating the title or recipient name. An answer alone cannot earn the point.

| Letter | Grounded / 3 | Specific / 3 | Decision and limitations |
| --- | ---: | ---: | --- |
| Noor, ambiguous equipment | 2 | 2 | Bramble’s foldable chart. The invitation uses family stories. The magnetic activity repeats “tiny” without explaining why it fits. Comparing stickers misses the screen citation. |
| Ivy, USD 4 and no sweets | 3 | 0 | Pip’s hunt card. All three are relevant. Questions compare alternatives but largely repeat the title. Magnetic strips alone would not necessarily hold puzzle pieces. |
| Ari, owns headphones and wants quiet | 2 | 2 | Pip’s beat cards. The invitation and cards address music. The USB interface assumes a compatible host. The crowd and beat-app questions connect to quiet and beats. The final headphone comparison uses the wrong clause. |
| Sol, unusual interest and folding desk | 2 | 1 | Bramble’s sketch pad. The game echoed a prompt length instruction. Only the notebook comparison ties the decision to map drawing beyond the title. Sharing a map need not reduce costs. |
| Bea, surprise without clutter | 3 | 2 | Pip’s game. The invitation addresses clutter and the scraper addresses dough. The loaf comparison misses clutter. Santa compared the game with a loaf mentioned in discussion instead of another eligible proposal. |
| Noor revised, no books or maps | 2 | 2 | Pip’s story night. The map was stamped. A reply proposed making a storybook despite the restriction. It did not become the chosen title. |
| Jun, sharing and owned pencils | 3 | 2 | Bramble’s portfolio. The handmade and bus questions use details from the letter. The prompts question overlooks Grandma. Santa called the competing handmade sketchbook ready-made. |
| **Total** | **17/21** | **11/21** | Several questions still rely on the same “why X over Y” construction. |

**Unsupported claims.** I counted one direct contradiction in the seven final explanations, Jun’s sketchbook, and one clear ungrounded equipment dependency among 21 proposals, Ari’s interface. I flagged two unsupported causal suggestions among 21 answers, magnetic strips holding pieces and map-sharing lowering costs. No fabricated precise dimensions or invented past family memories observed in these seven runs. This narrow count excludes uncertain availability, vague creative suggestions and omission of explicit constraints. No confidence or correctness guarantee follows.

## Changes after observation

The seven-letter evaluation started with the revised objectives, title-sorted anonymous judging and measurement filters. It retained the original results when subsequent checks were added. The offline audit identifies one new equipment rejection, one instruction echo and one answer reintroducing books. The exact earlier estimates and verdicts remain in the record. All seven winning IDs still clear the final Accountant. A later mobile check also exposed a star chart under “no maps” and an unmentioned telescope in a proposed action. Regression tests and the final browser rerun cover these. No historic result was silently rescored as a new live run.

The two exploratory pilots are outside these denominators. Ivy received three variations of a dinosaur puzzle. Santa echoed an internal ID. I tightened the decision objectives and filtered codes. Merry now offers a personal message or invitation, Pip a playable event and Bramble a usable object. That improved differentiation in the second Ivy attempt but can make invitations and games repetitive.

## Does Santa favor Merry?

M2’s local model chose Merry in six of eight letters. Those local suggestions frequently paired a keepsake with an everyday activity while Bramble sometimes solved an unrelated nuisance. Both prompt fit and an intrinsic preference were plausible. M3 gives the hosted judge complete entries sorted by title with opaque IDs, then converts the selected gift and question back to their real owners. There are no win quotas.

In the seven Groq runs, Bramble won three, Pip four and Merry none. Three Merry entries were ineligible. The first sorted item won six times. For the three fully eligible letters unaffected by the later content checks, I replayed the recorded candidates and exchanges, reversed the entry order and reassigned IDs before sending just the final decision to Groq. Noor retained Bramble, Ivy switched from Pip to Merry and Jun from Bramble to Merry. One reversed explanation also made an unsupported durability comparison. This is compatible with order sensitivity or ordinary variation. It cannot establish either as the cause or show that the model is unbiased. The provider and cases differ from M2.

## Capacity rehearsal

Two simultaneous full workflows used real Groq. Both saw an HTTP 429. Bea recovered after a short wait and finished in 6.861 s. Ari stopped at 2.552 s with a retry message. This was one success in two attempts. It was not a test of the Vercel rule. The successful debate exposed trailing clause IDs in speech, which the final formatter strips. A later isolated live workflow exercises recovery after the quota refills. See the [deployment checklist](deployment.md) before allowing public traffic.
