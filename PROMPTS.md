# Development log
Actual user request (attached text preserved in brief.txt) plus “refrnec design is also added . ask me the api key when needed its not gemini but openrouter”. Prior user command installed Leonxlnx/taste-skill. No subsequent development prompts so far. The entries below document work under that request.

1. Empty workspace. Established Next app structure, Zod packet/answer contracts in lib/schemas, strict TS config and server env template. Confirmed openai/gpt-4.1-mini lists response_format and structured_outputs via the OpenRouter models endpoint. No credential in environment. First npm install hit a read-only cache, retry uses /tmp.

2–4. OpenRouter only, with an anchored grammar in lib/ai/local.ts so the supplied demo runs offline. The user chose “Continue offline for now” and “Publish to GitHub and deploy to Vercel”. Extraction prompt is in prompts/extract.ts. Authority is frozen before proof selection, then lib/engine/verifier independently replays decisive proofs. The first two authority tests passed, followed by all five including API checks. No live provider results.
5–6. Added synthetic generator, score and holdouts. First suite: 109 passed, one skipped, one failed. Two conflicts in a conjunction produced four citations instead of three. Changed decision.ts to consider alternative conflicts for conjunctions. Added provenance, size, NOT and typed value checks.

7. Built the five pages under app and components with a generated night meadow inspired by the user reference. Initial screenshot exposed a fieldset expanding to show all 30 rows. Constrained the list in globals.css. TypeScript passed. Lint initially reported two unnamed config export warnings, fixed by naming exports.
8. Tested real navigation and reruns via scripts/browser.mjs. A Next dev restart interrupted the batch. Switched to a production build for the complete check and grouped progress renders every five cases.
9. Production build, typecheck, lint and 116 offline tests passed. One live test skipped. Chromium verified six counterfactual flips, citation editing, graph navigation, docs, the synthetic batch and five routes at 390 and 1150 px. The optional Taste screenshot helper could not launch Chrome, so Playwright was used directly. See EVALUATION.md. HTTP smoke checks passed on localhost. npm audit --omit=dev returned zero vulnerabilities. No provider key detected in client assets.
10. Added README, EVALUATION and HTTP checks. GitHub integration returned 403 for repository creation. Account deployment requires Vercel authentication.

The first Vercel anonymous build succeeded locally but remote assembly failed on .env.example. Allowed just this empty template in .vercelignore. The private preview uses an ignored source-download page. HTTP smoke tests and ZIP integrity checks passed on its non-loopback address.

Retried Vercel with the prebuilt output and corrected ignore rules. Vercel reported READY. Verified the remote homepage and used node --use-env-proxy scripts/http.mjs against the temporary HTTPS origin because direct Node egress was refused. Demo, detailed analysis, duplicate and full-packet assertions passed. The temporary deployment must be claimed. No public GitHub URL was obtained.

## Redesign

The user asked to “Separate the landing page and workspace”, “Integrate OpenRouter as the runtime AI provider for VERIDICT” and “Verify that the application processes unseen document packets using OpenRouter rather than relying exclusively on local rules.” They chose independent art direction and deferred key configuration.

- Replaced the shared botanical opening in app/page.tsx and components/Shell.tsx with a separate animated SVG workflow, GSAP scroll demos, Motion transitions and a dark workspace. Extracted a reusable React Flow view. The first desktop capture showed a full-width run button compressing the import controls. Removed that width rule, adjusted small-screen labels and moved graph controls away from source nodes. Chromium checked moving dots, scroll changes, timed demo progression, document expansion and graph tabs. The separate Relay screenshot was unavailable, so visual review used the written brief.
- The earlier parser bypassed the provider for recognized forms. lib/ai/provider.ts now prioritizes OpenRouter whenever configured. The initial report uses a separate offline function. Server errors are sanitized. Vitest isolates offline credentials and includes a randomized opt-in test. See EVALUATION.md for actual limitations.

Release check. Both production Chromium scripts passed, plus mobile import and missing-provider handling. The clean Vercel archive was assembled from b2335bb. HTTP checks verified the separate pages and exact judging response. A previously unseen packet returned 503 without a key. The temporary deployment needs an owner claim.
User request “check”. Production used OPENROUTER_KEY. Added alias support and a regression test. Initial provider check failed with a generic rejection. Added an output budget and sanitized status mapping in lib/ai/provider.ts. 119 offline tests passed, one skipped. Live HTTPS checks passed on db01117. Original provider rejection cause unconfirmed.
The user supplied a screenshot showing “Incomplete packet or unverifiable source excerpt”. Reproduced HTTP 502 on the 30-document sample. Changed prompts/extract.ts and lib/ai to use explicit irrelevant IDs and original source text, added validation retry and removed conflicting empty state in Workspace. 122 tests passed, one opt-in live test skipped. Tested production separately.
User requested a standalone floral hero with product-related 3D elements. Added original glass evidence artwork and SVG pulses. Chromium checked the landing page and workspace at three sizes. Type checks and lint passed, 122 tests passed, one skipped.
User requested improvements below the approved hero. Redesigned the pipeline, walkthrough, grade experiment and footer. Chromium passed desktop, tablet and phone checks. Type check, lint and 122 tests passed, one live test skipped.
User requested a matching logo, updated colors and fonts, and improved top navigation. Added an original leaf checkmark SVG, DM Sans, and a responsive navigation bar. Chromium checks passed including mobile keyboard navigation. Type check, lint and 122 tests passed, one live test skipped.

## Backend reliability and scoring audit

User request excerpt “Run deterministic tests first. Ask before executing large batches of paid API requests.” The user also required no UI changes or rebuild and genuine measurements.

1. Inspected the supplied scoring brief, request handler, provider, typed extraction, authority resolver, proof search, verifier and tests. Ran the original offline suite first, with 122 passes and one skipped live test. The existing 100 generated cases used 20 base variants.
2. Wrote 30 hand-labeled reasoning cases and a seeded audit runner. Measured 22/30 correct and 81.73/100 mean score on the baseline. Recorded one proof-search failure and two tie-dependent citation changes. Tested three live production packets separately. Added transport and malformed-output probes, then froze the tests in 3c25e30 before changing backend code.
3. Corrected field-level provenance, equivalent rule comparison, NOT and waivers, unresolved alternatives, dates, equivalent proof sources and tie ordering. Hardened model output validation, retry handling and the response scorer. Reran the frozen benchmark. The 30 annotated cases and 104 legacy handler cases passed.
4. Additional edge probes exposed five failures in six checks including a cycle detection regression after filtering orphan corrections, message-to-waiver promotion, date handling and JSON media type matching. Fixed those and reran. A further mixed-waiver test produced “Proof verification failed” when an uncertain waiver sorted ahead of an unconditional one. Restricted the decisive proof to effective waivers. Added a virtual-clock stalled request test.
5. Reran the same scored suite and recorded raw results in tests/audit. Final type check and lint passed. Vitest passed 146 tests with one skipped live test. No model prompt changes, front-end edits, application rebuild or deployment. The production sample measures the existing release only.

## Final end-to-end audit

The user requested a separate raw-document audit, a deployment candidate, and approval before a large paid run or deployment. The user subsequently restricted tests to the existing production endpoint and then said “dont use any paid models”.

1. Froze 50 new cases and human-readable reasoning labels at 78193ab. Validated 30 documents per case and separated raw payload construction from engine references. The existing endpoint exposed no model selector. No usable key was supplied to the local process. No large batch ran.
2. Three production preflight calls before the paid-model prohibition yielded two correct decisions and a 502. One correct answer concealed an omitted waiver expiry. The failed body was discarded, so no specific provider cause was established. No more inference calls were made.
3. Tested interleaved responses and reproduced four validation failures. Hardened completion and identifier checks and rejected reversed date intervals. Added a failing expiry regression, restored narrow ISO date boundaries from source, and clarified extraction instructions. Replayed the saved response without network access. Created four fresh independent cases after fixes.
4. Ran reference-only ablation and variant checks, failure-path HTTP tests, TypeScript, lint, Vitest, and an isolated local production build and route smoke checks. Recorded the limits in EVALUATION.md. No deployment.

The subsequent request “improv the deisgn of this homescreen as well” showed /workspace. Refined the three-panel presentation there after the audit commit, with a floral question header, document selection, source details and verdict styling. Verified Chromium desktop, tablet and phone interactions, the final production build and local API smoke cases with provider credentials disabled. No deployment or model calls.

## Submission preparation

User request excerpts — “Prepare VERIDICT for final Context War hackathon submission.” “Implement safe request deduplication and caching if not already present.” “Do not introduce new features or fabricate evaluation results.”

Repeated judging requests could duplicate inference. Added process-local sharing and bounded success reuse in lib/judging.ts and lib/handler.ts. Added tests/unit/judging.test.ts and gave the stalled transport test in tests/unit/resilience.test.ts a separate provider identity to avoid reusing an earlier success. TypeScript, ESLint and 218 tests passed, with three optional tests skipped. Provider traffic was simulated. No UI or model configuration changes. Added public/benchmarks.md, PREBUILT.md and updated README.md and EVALUATION.md. The cache cannot coordinate separate instances. Real provider capacity remains unknown.

After “Deploy after checks pass”, exported the raw packets, checked the production build and ran both Chromium suites and local HTTP assertions. The run with export passed 219 tests and skipped two gated checks. Deployed 72e4e4d to the existing Vercel project. Verified the public alias, source hashes, static report and two invalid POSTs. No inference was sent to production. Recorded the deployed revision and verification limits in README.md and EVALUATION.md. The initial GitHub push returned HTTP 403 despite account-level write permission.

## Targeted Context War audit

User excerpts — “Perform one final targeted scoring audit of VERIDICT against the official Context War requirements.” “Write failing regression tests before applying fixes. Only modify code for reproduced problems. Preserve all existing passing tests.”

Added tests/unit/submission.test.ts in e09df87 and 40512f4. The first run failed eight of sixteen tests. Deferred proof expansion and added bounded exact search in lib/engine/evidence-optimizer.ts and lib/engine/decision.ts. Compared documented uncertainty alternatives and retained relevant waiver evidence. Changed lib/engine/verifier.ts to try subsequent proofs. A follow-up injected unrelated evidence that replayed as unknown. Added witness coverage and deletion checks after reproducing that error. The full baseline checkout failed eleven of nineteen targeted checks. All nineteen passed at 2942420. EVALUATION.md records the scope, measured results, remaining ambiguity and release checks. No changes to the UI, authority resolver or provider. No paid calls or deployment.
