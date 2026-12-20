# How the workshop works

## The letter and the poster

The opening uses a paper post office and a handwritten letter. The council uses a three-column poster that stacks on narrow screens. Each portrait, proposal and exchange stays with its gift. Marked passages connect the argument to the letter. Fraunces carries the display and reading text. Kalam is reserved for handwriting.

`app/page.tsx` manages the letter, request and reply. `app/reading.ts` derives the speaking order from available events. Playback changes emphasis while leaving the exchange readable. `app/room.tsx`, `app/dispatch.tsx` and `app/props.tsx` stage the council. Motion respects reduced motion, and synthesized sound is opt-in. `scripts/scenery.mjs` generates the vector scenery.

## One letter, one bounded council

1. `lib/letter.ts` validates the fictional letter and budget. `lib/admission.ts` checks origin, request limits and hosted access.
2. `app/api/workshop/route.ts` streams newline-delimited JSON. `lib/workshop.ts` runs three pitches concurrently, validates quoted evidence and checks prices and eligibility before Santa chooses. The challenges and verdict follow the proposals.
3. `lib/model.ts` manages provider selection, timeouts and retries under a shared call budget. Hosted inference uses Gateway OIDC with optional Groq fallback. Local development also supports Ollama.
4. The visitor’s prediction does not change Santa’s choice. A new letter stops the previous request. The saved example in `public/recorded.json` is labelled throughout the replay.

The story gift is opt-in. Selecting **Also wrap a playable gift** before sending the letter requests it. The same workshop request emits the verdict first and uses only the council’s remaining time and inference attempts for the story. A failed story leaves the verdict available. The giver reviews both paths and can add a note locally before saving or printing.

The older trials in `docs/m4/` are immutable inputs to the offline audit. Live evaluation writes separate files under `output/`.

## Three letters for you

A pocket Christmas mail game for a fictional recipient, like a letterpress puzzle tucked inside a greeting card. A single folded sheet on navy (#14243a), cream stock (#fff8e6), ink (#241915), cranberry (#882639), muted pine (#255347) and postal gold (#e3a93a). Fraunces for type and Kalam for handwritten greetings, scale ratio 1.25. Four-pixel spacing, square corners, solid ink rules and dashed cut lines. A torn-off numbered stub marks the active envelope. Open one at a time, with the alternate paths and solution on the giver's proof. Print one sheet of three cut-apart letters with a separate answer slip. No dashboard, stock icons, gradients or ambient animation.
