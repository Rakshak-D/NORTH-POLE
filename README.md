# NORTH POLE
Three elves. One letter. One verdict.

A Christmas gift finder for fictional recipients. Write a letter or choose Jun, Noor or Bea. Send it, read each tag and its highlighted evidence, hear the exchanges, then break Santa’s seal. Use Add a constraint to continue the same letter. All prices are model estimates. No retailer lookup, purchases, account or persistent recipient store.

## Run locally

Tested with Node 24.14, npm and Ollama 0.40.19 on Windows. With Ollama running and gemma4:e2b installed, run these commands from the project root.

```powershell
npm ci
npm run dev
```

Open http://localhost:3000. This checkout already has dependencies installed. To use the optimized build run `npm run build` and then `npm start`. The local server contacts Ollama at 127.0.0.1 port 11434. If the model is missing, provision it in Ollama first. No key is needed for local use.

## Optional hosted inference

Copy .env.example to .env.local if the latter does not exist. Set AI_PROVIDER to groq, GROQ_MODEL to the exact ID of a JSON-object-capable chat model available to your account and GROQ_API_KEY to your own key using a private editor. Restart Next.js. Never put the key in client code, NEXT_PUBLIC variables, chat, screenshots, commands or commits. With Groq enabled, the server sends the fictional letter and model outputs to Groq. The hosted path is unverified. Set the same private server variables on any future hosted deployment. Hosted servers cannot use your laptop’s loopback address.

## Check the workshop

- `npm test` runs the deterministic tests without live inference.
- `npm run evaluate` performs five paired live trials, replacing docs/evaluation.json. Preserve the existing evidence first. It uses the process environment, not Next’s .env.local loader.
- `npm run browser` drives installed Chrome with Playwright, using APP_URL or http://127.0.0.1:3196 by default. Set `$env:APP_URL='http://localhost:3000'` for the default Next port. It replaces the corresponding output/playwright captures. Browser checks require a live model. Only the connection failure check simulates an outage.
- [Milestone report](docs/M1.md) · [Development transcript](docs/transcript.md) · [Credits](docs/credits.md) · [Design](DESIGN.md)
