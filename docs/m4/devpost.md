# NORTH POLE

**Three elves. One letter. One verdict.**

## Elevator pitch

Write Santa a letter about someone imaginary. Three elves who disagree about everything each tie on a gift, then argue over your words. Place your bet, break the wax seal and see whose gift Santa picks.

## Inspiration

A good gift can be useful, personal or delightfully odd, and it is rarely all three. I wanted to hear those instincts fight over the same letter, on Santa’s desk, after closing time.

## What it does

Write a few lines about a fictional person and set a budget. The elves read over the edge of the paper while you type.

Bramble asks whether it will still be in use in March. Merry asks whether they will feel known. Pip asks what face they will make. Each one underlines the words that gave them the idea and ties on a tag.

Then every gift is challenged by a rival. Its owner can stand by it, adjust it or give way, and sometimes they really do give way. Before Santa answers you say which gift you would give. Break the seal and he writes back with his choice, what he gave up and one idea for how to hand it over. Add a PS and the council starts again.

## How I built it

One illustrated desk in Next.js, React and TypeScript. The elves pitch in parallel, one call writes the argument and one call decides. Pitches come from two different models, so the elves do not share one imagination.

Their voices come from worked examples instead of lists of adjectives. The model writes the words and code keeps the rules: quotations come from your letter, prices are compared with your budget, owned or excluded things are stamped, and Santa can only choose a gift that passed. He reads the argument without being told whose gift is whose. Prices are the model’s estimates, not shop prices.

## Challenges

The first version used one model and its whole minute’s allowance. A second letter soon after could fail. Groq meters each model separately, so the workshop now moves a call to another model when the first is busy.

The harder problem was making the argument worth reading. Early elves asked “Why choose this over that?” and answered politely. Short examples of funny, specific, honest lines did more than any instruction.

## Accomplishments

The letter stays on the desk from first word to signature. The whole journey works with a keyboard, on a 320 pixel phone and with reduced motion. If the AI is unavailable you can watch an earlier council, clearly marked as a recording.

## What I learned about AI

Santa can still change his mind when the same gifts are shown in another order. Good writing can hide a weak reason. So arithmetic and eligibility live in code, and I read the raw arguments instead of trusting a passing test.

## What’s next

Real shop prices, and a council that remembers what you gave last year.

## Built with

Next.js, React, TypeScript, Zod, Groq, OpenAI gpt-oss-120b, OpenAI gpt-oss-20b, Qwen 3.8 27B, Web Audio, SVG, CSS, Vitest, Playwright, Vercel Firewall SDK

## Credits

Solo project. OpenAI Codex and Anthropic Claude Code assisted with planning, code, design, testing and documentation. OpenAI image generation made the original desk and cast. The blinking and talking frames were derived from that art with a script. Sounds are synthesized in the browser. Fonts are Fraunces and Kalam under the SIL Open Font License.

---

**Private checklist. Leave this out of the story.**

- Replace the M3 text, thumbnail, screenshots and video. They show the old version.
- Thumbnail: `docs/m4/thumbnail.png`. Screenshots: `letter`, `beat4`, `choose` and `verdict` at 1440 and `beat4` at 390, from `output/playwright/m4/replay`. They show the finished page with saved live answers.
- Add the public app or source link. None exists yet.
- Check the AI assistance disclosure against the event rules. The rules page refused automated reading, so this review did not verify it.
- Confirm the applicable deadline on the event page.
