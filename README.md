# VERIDICT

**Live website** · https://fleet-lagoon-eqmktee.vercel.app

**Which records prove a student qualifies for a placement drive?** VERIDICT reads a packet of policies, transcripts, corrections and messages, then returns a decision with the smallest supporting set of up to five records.

[Open the workspace](https://fleet-lagoon-eqmktee.vercel.app/workspace) · [API examples](https://fleet-lagoon-eqmktee.vercel.app/docs) · [Benchmark report](public/benchmarks.md) · [Development log](PROMPTS.md) · [Component disclosures](PREBUILT.md)

![VERIDICT offline sample showing the source documents, selected policy and three citations supporting Asha’s eligibility](docs/workspace.png)

## Follow one decision

In the 30-record sample, Asha has a **7.2 CGPA**. An early draft sets the minimum at 7.5, but the final policy lowers it to 7.0. The difference changes her result.

| Record | What it establishes | Cited? |
| --- | --- | --- |
| D1 · Final policy | At least 7.0 CGPA and zero active backlogs | Yes |
| D2 · Draft | Proposed a 7.5 minimum before D1 replaced it | No |
| D3 · Official grade | Asha has a 7.2 CGPA | Yes |
| D5 · Official backlog record | Asha has zero active backlogs | Yes |

**Verdict — eligible.** D1 defines the requirements. D3 and D5 prove she meets both. Open **Evidence graph** to trace the citations. To test a different outcome locally, edit D5 to read “Asha has 1 active backlog.” and run the analysis again. D1 and D5 now prove ineligibility on their own.

## Run locally without an API key

Use Node.js 24 and npm. From the repository root, run

```sh
npm ci
npm run dev
```

Open [localhost:3000/workspace](http://localhost:3000/workspace). Leave both OpenRouter key variables unset for offline testing. The local parser recognizes the bundled examples and a limited grammar. Unrecognized packets return HTTP 503 when no provider is configured.

## Context War judging API

**POST** `https://fleet-lagoon-eqmktee.vercel.app/api/context-war`<br>
**Content type** `application/json` · Public endpoint · No client credential required

The [supplied brief](brief.txt) describes 30-document packets and labels the input mapping provisional. This shorter example runs against your local server.

```sh
curl -sS http://localhost:3000/api/context-war \
  -H 'Content-Type: application/json' \
  --data-binary @- <<'JSON'
{
  "case_id": "case_001",
  "question": "Is Asha eligible for the Nexa placement drive?",
  "documents": [
    {"id": "D1", "text": "Final policy: CGPA must be at least 7.0 and active backlogs must be zero."},
    {"id": "D2", "text": "Draft policy: minimum CGPA is 7.5."},
    {"id": "D3", "text": "Asha's official CGPA is 7.2."},
    {"id": "D5", "text": "Asha has zero active backlogs."}
  ]
}
JSON
```

A successful response contains exactly two fields.

```json
{"decision":"eligible","evidence":["D1","D3","D5"]}
```

- `decision` is `eligible`, `ineligible` or `insufficient_info`. Missing facts or unresolved conflicts can produce `insufficient_info` unless another fact conclusively rules the student out.
- `evidence` contains 1–5 distinct IDs from the submitted packet. The server accepts 1–60 documents, at most 4,000 characters each and 128,000 bytes per request.
- Invalid requests and provider failures return non-2xx JSON errors. Use `POST /api/analyze` for detailed checks, exclusions, source text and timing.

## How the engine selects evidence

1. **Extract facts.** [OpenRouter](lib/ai/provider.ts) interprets natural language using the [extraction prompt](prompts/extract.ts). [Validation](lib/ai/schema.ts) checks record coverage, IDs and supplied excerpts. A correct quote can still be misinterpreted.
2. **Resolve authority.** The [resolver](lib/engine/authority.ts) applies student and company scope, dates and explicit corrections across the full packet. Removing a citation cannot bring a superseded record back into force.
3. **Evaluate requirements.** The [decision engine](lib/engine/decision.ts) evaluates the rules deterministically. A failed requirement can defeat a conjunction. Every alternative must fail to rule out an OR pathway.
4. **Check the proof.** The [optimizer](lib/engine/evidence-optimizer.ts) combines overlapping citations and selects a shortest proof. The [verifier](lib/engine/verifier.ts) replays decisive answers and tests citation removal. An unrepresentable proof or exhausted search budget can return HTTP 422.

## What has been measured

All cases below are synthetic. The reference runs supply structured facts directly, so they measure reasoning independently of language extraction.

| Evaluation | Correct decisions | Mean evidence /60 | Mean case /100 | Invalid |
| --- | ---: | ---: | ---: | ---: |
| Annotated regression after fixes | 30/30 | 60 | 100 | 0 |
| Separate reference cases | 50/50 | 60 | 100 | 0 |
| Earlier live smoke test | 3/3 | 60 | 100 | 0 |
| Later live preflight | 2/3 | 40 | 66.67 | 1 |

The later live preflight included one HTTP 502 and one correct verdict with a missed expiry date. Both live runs predate the deployed release. **Live accuracy on the 50-case set remains unmeasured.** See [evaluation methods and saved results](EVALUATION.md) for latency, scoring, shuffles and citation-removal tests.

## Verify a checkout

```sh
npm run check
npm run lint
LIVE_TEST=0 npm test
npm run build
```

With the offline server running in another terminal, run `node scripts/http.mjs http://localhost:3000` to check the example, detailed analysis, duplicate IDs and a full packet. For browser checks, set `CHROME` to your Chromium executable and run `npm run browser`.

## OpenRouter and deployment

> **Cost and privacy** — Configured analyses send the packet to OpenRouter and its upstream provider. Use fictional records only. The default model is paid. Public requests can consume credits.

Copy [.env.example](.env.example) to `.env.local` for local configuration, or set the variables in Vercel and redeploy. Keep credentials server-side and out of Git. Never use a `NEXT_PUBLIC_` prefix for a secret.

| Variable | Purpose |
| --- | --- |
| `OPENROUTER_API_KEY` | Server credential. The legacy fallback is `OPENROUTER_KEY`. |
| `AI_PROVIDER` | Defaults to `openrouter`. |
| `AI_MODEL` | Defaults to `openai/gpt-4.1-mini`. Check [current pricing and JSON support](https://openrouter.ai/models) before changing models. |
| `INPUT_MAP` | Optional JSON mapping for alternative input field names. |

The judging route shares identical in-flight requests and reuses up to 128 successful answers per process for 60 seconds. Failures and detailed reports bypass reuse. Separate instances may repeat work. OpenRouter gets up to two attempts with 24-second deadlines. Upstream quotas and hosting protections can still block requests. Set a spending limit before exposing a funded key.

**Verified deployment** · [Live application](https://fleet-lagoon-eqmktee.vercel.app) · Vercel `dpl_6GR3oikiGKE12dCxL8Ttij9WZTuE` · Commit `5ce8d7132bb375490aa4ad3f187b7be84b517ec8`

The release audit matched all 86 expected deployed files. It checked successful responses locally and invalid requests in production. Later documentation changes leave the application code unchanged.
