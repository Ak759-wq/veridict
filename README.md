# VERIDICT
Every decision deserves proof.

A campus placement eligibility workspace for the Klymb.ai Context War brief. This is an independent implementation. The bundled cases are synthetic. No official qualifying set was supplied.

## Submission

[Application](https://fleet-lagoon-eqmktee.vercel.app) · [Workspace](https://fleet-lagoon-eqmktee.vercel.app/workspace) · [Source](https://github.com/Ak759-wq/Ak759-wq-veridict) · [Benchmark report](public/benchmarks.md) · [Disclosures](PREBUILT.md) · [Development log](PROMPTS.md)

Send POST requests to `https://fleet-lagoon-eqmktee.vercel.app/api/context-war` with JSON fields `case_id`, `question` and `documents` (an array of objects with string `id` and `text`). The brief uses 30 documents. The server supports 1–60, up to 4,000 characters each and 128,000 bytes total. Success contains only `decision` (eligible, ineligible or insufficient_info) and `evidence` (1–5 unique input IDs). Errors carry no verdict. Failed requests can score zero.

## Run locally

Use Node 24 and npm. Run `npm ci` then `npm run dev`. Open http://localhost:3000. Launch Workspace opens /workspace. The initial 30-record packet includes the four demonstration records plus labeled noise. Local rule analysis works immediately. Use Load sample for the exact four-record example.

To enable OpenRouter runtime extraction, copy .env.example to .env.local and set OPENROUTER_API_KEY server-side. Restart the process. AI_PROVIDER defaults to openrouter. AI_MODEL defaults to openai/gpt-4.1-mini. The model catalog advertises response_format support. In an earlier release live extraction was verified on a synthetic correction case. No Gemini dependency. A request that needs a model and lacks a key returns 503. Never expose the key with a NEXT_PUBLIC prefix. No persistent database. Changes live in the current tab until refresh. Export JSON to keep edits.

## Interface

- / has an animated walkthrough, reasoning pipeline and an interactive grade experiment.
- /workspace lets you browse, filter, edit, import, export and analyze. Changes invalidate results.
- /evidence visualizes the current report and explains exclusions.
- /evaluation executes individual and batch calls to the actual judging route. Import an array of {packet, expected, accepted, pair?}. The accepted field is an array of arrays of document IDs. Download the dataset for examples.
- /counterfactual compares two real analyses with one changed or added record.
- /docs includes the request tester and copyable cURL and JavaScript examples.

## API

POST application/json to /api/context-war. The demo and HTTP assertions are in scripts/http.mjs. Success returns exactly {"decision":"eligible","evidence":["D1","D3","D5"]} for that example. POST /api/analyze adds records, checks, source, timing and supersession edges. Both routes use identical validation and engine code. INPUT_MAP supports mapping the canonical keys to alternate names. The UI uses canonical fields. See .env.example. Errors are non-2xx JSON.

## Pipeline and limitations

1. Validate packet size, field lengths and unique IDs. With a key configured, every analysis POST including each batch case sends the complete packet to OpenRouter. The build-time sample is labeled separately and never calls the provider. Only without a configured key can the anchored offline grammar in lib/ai/local.ts be used. Unrecognized language then returns 503. GET /api/analyze returns a configuration flag. This flag cannot verify key validity or available credits. See prompts/extract.ts. Two attempts maximum, 24 seconds each. No fabricated fallback on failure.
2. Validate extracted structure, one row per ID and exact source excerpts. Natural-language interpretation still depends on the model. Verbatim quotes do not guarantee the model correctly represented their meaning. Use fictional records. Configured requests send all records to OpenRouter and its model provider.
3. Resolve identity, time bounds, policy scope and explicit replacements before pruning any evidence. Facts are replaced per field. Missing as-of dates for dated records produce uncertainty. Different active rule trees in the same scope are treated conservatively as conflicting. Independent components use separate scopes. Extraction expects one primary classification and subject per record, consistent names and units, explicit correction targets and unconditional field waivers. Compound multi-student records and implied amendments need special review.
4. Evaluate AND, OR, NOT with four states. A single failure defeats a conjunction. All paths must fail for a disjunction to fail. Missing data never means false. The graph shows individual tests, including unused alternatives. Inspect the source policy for logical grouping.
5. Combine provenance sets by union, drop supersets and select shortest proofs, breaking ties by numeric-aware ID ordering. A policy alone can identify a missing required fact when absence is established from the full packet. A conflicting pair explains an unresolved field. Proofs cannot restore discarded records. Independent Boolean replay checks the entire packet and the chosen citations, including deletion checks for decisive answers. Missing information always relies on full-packet inspection. No 1–5 record proof, cycles or a search exceeding 2,048 surviving sets or 150,000 candidate combinations returns 422 instead of a truncated answer.

## Checks and deployment

Run npm run lint, npm run check, npm test and npm run build. Start with npm start. For a local Chromium installation run CHROME=/path/to/chromium npm run browser. Run node scripts/http.mjs http://localhost:3000 for API smoke checks. See EVALUATION.md for results.

On Vercel use the Next.js preset and Node 24. Configure the server variables from .env.example and redeploy after changes. Both routes are public by design. Before enabling paid calls set a key spending limit, configure firewall rate limits at the host and monitor usage. No authentication, persistent packet storage or built-in distributed rate limiter. No real student data should be submitted.

## Verify the model

After configuring .env.local, run the following against the real service. The test generates unique document IDs, exercises a natural-language policy with an official correction and verifies the source, verdict and minimal evidence. This uses provider credits. The default tests prevent accidental paid calls.

```sh
LIVE_TEST=1 node --env-file=.env.local node_modules/vitest/vitest.mjs run --project live
```

Use an unconfigured server for offline browser and batch testing. Run `node scripts/verify-motion.mjs` with BASE_URL set to the server URL and CHROME pointing to a Chromium binary. Never submit confidential records.

## Judging reliability and model costs

The judging route shares up to 64 concurrent identical-packet analyses per process across distinct keys. Further distinct keys proceed independently. A SHA-256 digest covers the validated ordered packet and server model, provider and credential settings. A process keeps up to 128 successful answers for reuse within 60 seconds, with lazy expiry and oldest-first eviction. It stores no raw documents in the completed cache. Errors and detailed analyses bypass reuse. HTTP responses specify no-store. A wrong but structurally valid verdict can repeat during that minute. Separate Vercel instances and cold starts can repeat work.

There is no per-IP application quota. Vercel protections, upstream limits, timeouts and account balance can still prevent judging. OpenRouter receives at most two attempts with 24-second deadlines. A long Retry-After can return 429 immediately. Avoid restrictive shared-IP firewall rules for judges. A public endpoint with funded credentials can incur charges even with caching.

The server also accepts OPENROUTER_KEY as a legacy fallback. The default model is paid. The [OpenRouter catalog](https://openrouter.ai/api/v1/models) listed google/gemma-4-26b-a4b-it:free, google/gemma-4-31b-it:free and z-ai/glm-5.3:free at zero input and output token prices with response_format support during review. These are candidates only. Availability, quotas, actual JSON compliance, speed and extraction quality remain unverified. No model switch or automatic fallback was added. A configured status cannot establish pricing or a working credential.

## Verified production deployment

Vercel deployment `dpl_Hu5qbgKjzJfV1tidVjZvNYKBvepS` serves commit
`72e4e4d712313da5d3ba2f0e42e3e8f16c1dc86c` at the production URL above.
The subsequent documentation commit records verification only. The supplied
brief labels the input mapping provisional. No separate official dataset schema
was available. The final release received offline successful-response tests
and public request validation tests only. A configured OpenRouter credential
is present. No project AI_MODEL override appeared in production settings.
Assume the paid default can be used for valid requests.
