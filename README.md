# VERIDICT
Every decision deserves proof.

A campus placement eligibility workspace for the Klymb.ai Context War brief. This is an independent implementation. The bundled cases are synthetic. No official qualifying set was supplied.

## Run locally

Use Node 24 and npm. Run `npm ci` then `npm run dev`. Open http://localhost:3000. The initial 30-record packet includes the four demonstration records plus labeled noise. Local rule analysis works immediately. Use Load sample for the exact four-record example.

For other language, copy .env.example to .env.local and set OPENROUTER_API_KEY server-side. Restart the process. AI_PROVIDER defaults to openrouter. AI_MODEL defaults to openai/gpt-4.1-mini. The model catalog advertises response_format support. Live extraction has not been verified. No Gemini dependency. A request that needs a model and lacks a key returns 503. Never expose the key with a NEXT_PUBLIC prefix. No persistent database. Changes live in the current tab until refresh. Export JSON to keep edits.

## Interface

- / and /workspace let you browse, filter, edit, import, export and analyze. Changes invalidate results.
- /evidence visualizes the current report and explains exclusions.
- /evaluation executes individual and batch calls to the actual judging route. Import an array of {packet, expected, accepted, pair?}. The accepted field is an array of arrays of document IDs. Download the dataset for examples.
- /counterfactual compares two real analyses with one changed or added record.
- /docs includes the request tester and copyable cURL and JavaScript examples.

## API

POST application/json to /api/context-war. The demo and HTTP assertions are in scripts/http.mjs. Success returns exactly {"decision":"eligible","evidence":["D1","D3","D5"]} for that example. POST /api/analyze adds records, checks, source, timing and supersession edges. Both routes use identical validation and engine code. INPUT_MAP supports mapping the canonical keys to alternate names. The UI uses canonical fields. See .env.example. Errors are non-2xx JSON.

## Pipeline and limitations

1. Validate packet size, field lengths and unique IDs. The local extractor recognizes only the explicit anchored grammar in lib/ai/local.ts. A single unknown document or question routes the entire packet to OpenRouter. See prompts/extract.ts. Two attempts maximum, 24 seconds each. No fabricated fallback on failure.
2. Validate extracted structure, one row per ID and exact source excerpts. Natural-language interpretation still depends on the model. Verbatim quotes do not guarantee the model correctly represented their meaning. Use fictional records. Free-form requests send all records to OpenRouter and its model provider.
3. Resolve identity, time bounds, policy scope and explicit replacements before pruning any evidence. Facts are replaced per field. Missing as-of dates for dated records produce uncertainty. Different active rule trees in the same scope are treated conservatively as conflicting. Independent components use separate scopes. Extraction expects one primary classification and subject per record, consistent names and units, explicit correction targets and unconditional field waivers. Compound multi-student records and implied amendments need special review.
4. Evaluate AND, OR, NOT with four states. A single failure defeats a conjunction. All paths must fail for a disjunction to fail. Missing data never means false. The graph shows individual tests, including unused alternatives. Inspect the source policy for logical grouping.
5. Combine provenance sets by union, drop supersets and select shortest proofs, breaking ties by numeric-aware ID ordering. A policy alone can identify a missing required fact when absence is established from the full packet. A conflicting pair explains an unresolved field. Proofs cannot restore discarded records. Independent Boolean replay checks the entire packet and the chosen citations, including deletion checks for decisive answers. Missing information always relies on full-packet inspection. No 1–5 record proof, cycles or a search exceeding 2,048 surviving sets or 150,000 candidate combinations returns 422 instead of a truncated answer.

## Checks and deployment

Run npm run lint, npm run check, npm test and npm run build. Start with npm start. For a local Chromium installation run CHROME=/path/to/chromium npm run browser. Run node scripts/http.mjs https://YOUR-HOST for API smoke checks. See EVALUATION.md for results.

On Vercel use the Next.js preset and Node 24. Configure the server variables from .env.example and redeploy after changes. Both routes are public by design. Before enabling paid calls set a key spending limit, configure firewall rate limits at the host and monitor usage. No authentication, data storage or built-in distributed rate limiter. No real student data should be submitted.
## Deployment record

Vercel temporary release built from commit 723a1dda1fe30635fc792424b16af03bafa89941. The anonymous URL https://express-jade-hy6j0fe.tmp.now is short-lived. It must be claimed to keep it. The homepage and both HTTPS routes passed the checks in scripts/http.mjs, including the four-record demo, a 30-record variant and duplicate ID rejection. No model key was installed.
