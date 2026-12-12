# NORTH POLE

**Three elves. One letter. One verdict.**

## Elevator pitch

Write Santa a letter about someone imaginary. Three elves underline clues, pitch gifts and challenge each other. An Accountant checks the budget. Break the wax seal to see Santa’s choice.

## Inspiration

A gift can be useful, personal or delightfully odd. I wanted to see those instincts argue over the same letter. I pictured Santa’s desk after closing time, with three pairs of mittens tugging at the paper.

## What it does

Write a few lines about a fictional recipient, choose a currency and set a budget. Or start with Jun, Noor or Bea. The examples fill the page and leave the decision to a live run.

Bramble looks for something that makes a task easier. Merry looks for a way to say “I noticed.” Pip turns an interest into a surprise you can try. Each elf pins a tag to the letter and underlines the words behind it.

The elves take turns questioning a rival and answering back. Sometimes a small room rules out a grand idea. Sometimes a practical suggestion wins because it leaves room for a shared ritual. The elves can agree when a proposal holds up.

An Accountant stamps proposals that fail its checks. Break Santa’s seal to see an eligible gift, its estimated cost, the trade-off and the question Santa weighed. Add another constraint to send the letter back.

## How I built it

I built a single illustrated desk in Next.js, React and TypeScript. The server numbers the letter’s clauses and asks three elves for independent ideas in parallel. One structured call writes the exchanges. Another selects a gift from the eligible options. A normal run takes five model calls.

Zod validates the replies. The server turns IDs back into actual quotations, checks competing gifts and compares integer minor units in the selected currency. The model estimates costs. There is no store search or price guarantee.

## Challenges

One elf suggested a telescope tripod to someone who liked the stars. The letter never mentioned owning a telescope. I changed Bramble’s objective and added checks for common accessories that need equipment. I also saw a model confidently invent a folded measurement. The workshop now rejects common unsupported measurements before they reach the page.

## Accomplishments

The letter stays in view from the first word through Santa’s signature. A reader can follow an idea from the underlined clue to the rival’s objection to the final decision. The same flow works with a keyboard and reduced motion.

## What I learned about AI

A valid citation can still be a weak argument. Reading the raw exchanges exposed assumptions that passing tests missed. I hid the elves’ names from the hosted final judge, kept arithmetic in code and treated recommendation quality as something to inspect. An estimated price and an appealing story still need a human check.

## Technologies

Next.js, React, TypeScript, Zod, Groq, OpenAI gpt-oss-20b, Ollama, Google Gemma 4 E2B, SVG, CSS, Vitest, Playwright and the Vercel Firewall SDK.

## Credits

Solo project. OpenAI Codex assisted with planning, writing and reviewing code, design, verification and documentation. OpenAI image generation created the desk and cast for this project. The cover reuses those illustrations. The stamp, paper details, motion and wax seal use CSS and SVG. Fonts are Fraunces and Kalam under the SIL Open Font License. Groq ran the hosted model. Ollama ran local comparisons. See the repository credits for licenses and details.

---

**Private submission checklist — omit this section from the story**

- Enter your own public Devpost name as the sole entrant. No additional collaborators.
- Supply one authorized, judge-accessible app or source link. No public link has been created.
- Upload thumbnail.png and the screenshots from output/playwright/m3. Keep workshop.webm ready as the live-run backup.
- Check the [event submission list](https://ai-sprouts-winter-hackathon.devpost.com/) and [schedule](https://ai-sprouts-winter-hackathon.devpost.com/details/dates) against organizer instructions. The [rules](https://ai-sprouts-winter-hackathon.devpost.com/rules) also describe a separate event-day cutoff. Use the earlier applicable cutoff.
