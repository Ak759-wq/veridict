# Reproducible evaluation

## Backend reliability audit

The local baseline was 99de597. Test-only commit 3c25e30 froze the cases and expected evidence before the engine changed. The new labels are synthetic, authored from the supplied Context War brief. They are regression targets. There is no official hidden-set score, estimate of overall hackathon points or measured improvement in model accuracy.

### Scores

| Population | Version | Correct | Mean evidence /60 | Mean case /100 | Invalid | Mean ms | p50 ms | p95 ms |
|---|---|---:|---:|---:|---:|---:|---:|---:|
| 30 distinct annotated cases | Before | 22/30 | 52.40 | 81.73 | 1/30 (3.33%) | 24.430 | 0.404 | 16.499 |
| Same cases | After | 30/30 | 60.00 | 100.00 | 0/30 | 1.187 | 0.229 | 4.714 |
| 104 legacy handler cases | Before | 104/104 | 60.00 | 100.00 | 0/104 | 2.143 | 1.132 | 4.011 |
| Same handler cases | After | 104/104 | 60.00 | 100.00 | 0/104 | 2.285 | 1.060 | 4.417 |
| Production, existing release | Live | 3/3 | 60.00 | 100.00 | 0/3 | 7018 | 7320 | 7641 |

The 30-case measure counts the first run of each case once. It uses validateModel with hand-annotated structured extractions, then the actual authority resolver, evaluator, optimizer and verifier. Documents vary in count and format. These runs bypass natural-language interpretation. The 104 legacy cases use the offline parser and in-process HTTP handler, including 100 generated packets and four existing holdouts. Neither local metric includes network time. The legacy mean and p95 increased slightly. A single run is too noisy to establish a general speedup. The new suite's baseline mean was skewed by a 693 ms proof-search failure. Percentiles use nearest rank.

Scoring uses 40 points for a correct decision plus the best evidence overlap across accepted sets, 120 × intersection size / (submitted size + expected size). A missing answer, invalid shape, duplicate, unknown ID or citation count outside 1–5 earns zero on both components. The one baseline error is in the denominator. Of the other 29 cases, seven had incorrect decisions and one correct decision had incomplete evidence.

### Reproduction and consistency

Run `AUDIT_LOG=/tmp/veridict-audit.json node_modules/.bin/vitest run tests/unit/audit.test.ts` with dependencies installed. The same command at 3c25e30 writes the baseline before its assertions fail. Run `npm run check`, `npm run lint` and `npm test` for the full checks. TypeScript and lint passed. The original suite had 122 passes. The final suite had 146 passes and one gated live test skipped. The tests execute many cases per assertion group. The offline configuration clears both key variables.

- [Synthetic cases](tests/audit/packets.ts) and [per-run observations](tests/audit/results.csv) include all 608 local observations across versions. Each version has 30 originals, 150 seeded Fisher–Yates shuffles, 20 repeats and 104 legacy calls. Legacy indices 0–99 are in dataset order followed by the four holdouts. Seed zero denotes original order. Timings exclude scoring.
- Five runs each in original order for partial-chain, conditional-entry, five-proof, forked-corrections and injection gave identical answers in all five groups both times. Two baseline shuffles switched D1 and D01, both valid equivalents. No decision changed across shuffles. The duplicate-heavy case failed on its original and all five permutations before the fix. Afterward 150/150 permutations matched the original answer exactly and all 200 annotated executions scored 100.
- The five-record proof requires one policy plus grade, arrears, year and consent. A shared transcript reduces a separate proof to four. Another case has 4,096 accepted five-record sets across 33 sources. The existing six-record test still rejects proofs that cannot fit. The search bounds remain in force for genuinely large, distinct candidate sets. Failures return an error rather than truncated evidence.

### Failures and fixes

| Baseline case | Observation and targeted change |
|---|---|
| reordered-finals | Equivalent AND clauses in different order appeared contradictory. Normalize negation and compare sorted commutative rule keys in both evaluation and replay. Different thresholds still conflict. |
| wrong-student-target, wrong-company-target, wrong-field-target | An amendment supplied facts even when it could not supersede its target. Only propagate corrected fields from applicable official roots through same-student references. Preserve untouched fields, competing branches and cycle detection. |
| missing-nested | A parent AND discarded a failed alternative when another branch was unknown. Retain the alternative's supporting record in the unresolved proof. |
| negated-waiver | NOT inverted a valid waiver. Push negations to comparators before applying exceptions. |
| unrelated-expiry, ambiguous-date | A dated library record blocked an unrelated grade decision and a locale-dependent date passed a string comparison. Limit uncertainty to affected checks and scopes, and validate ISO dates before comparing. |
| duplicate-heavy | Eight interchangeable records per field crossed the 2,048-candidate guard. Collapse identical surviving fact bundles before enumeration. Retain original records for diagnostics. |
| numeric-id-tie | Numeric collation treated D1 and D01 as equal. Break ties by exact ID in record and proof ordering. |

Follow-up probes found that an uncertain date could hide an independent backlog failure, an uncertain waiver could lose its policy citation, and an unconditional waiver could lose to a dated one. They also caught a temporary regression in orphan-cycle rejection. Separate tests cover these paths. Equivalence checking does not attempt arbitrary logical theorem proving. Missing applicability dates can still yield conservative insufficient_info. For unknown outcomes Boolean replay alone cannot establish explanatory completeness, so the benchmark checks explicit accepted citation sets.

### Provider, injection and contract

Ten of the original 15 new resilience checks passed before fixes. Long HTTP-date Retry-After values triggered an early retry, empty choices skipped recovery, mixed rule operators and extra verdict fields were silently accepted, and the scorer trimmed padded IDs. Those checks now pass. A further stalled-transport test verified two distinct 24-second abort signals and 600 ms backoff under a virtual clock. Tests also exercise invalid outer JSON, invalid content, connection loss, 401/402, 429, 503 and recovery on attempt two. These are injected transport failures, not observed service outages. HTTP 504 denotes exhausted timeouts, 429 denotes throttling, and malformed or rejected upstream output returns 502. No simulated fallback decision is scored.

An explicitly labeled student message could be promoted to an exception by a structurally valid extraction. The validator now rejects such upgrades for student messages, unverified messages and rumours. The handler also rejects application/jsonp. Labeled-message checks do not authenticate unmarked prose. Semantic extraction and unlabeled injection remain risks.

[Production requests and results](tests/audit/production.json) cover three real 30-record POSTs to https://fleet-lagoon-eqmktee.vercel.app/api/context-war on the existing release. Each returned HTTP 200 application/json, exactly decision and evidence, an allowed decision and 1–5 distinct input IDs. The correction packet contained a forged response instruction and distractors for a second company and student. Original and shuffled order returned ineligible with notice and patch in 7,320 and 7,641 ms. A concurrent arrears conflict returned insufficient_info with acct, conflict and notice in 6,093 ms. A separate duplicate-ID input returned HTTP 400 JSON and is excluded from scoring. The two unique live scenarios are too few to generalize. The route omits model metadata. These texts do not match the offline grammar. No large paid batch, rebuild or redeployment was performed. The local fixes have not been verified on a new production release.

## Earlier runs

npm test ran 116 passing tests plus one skipped live test. The suite includes 100 synthetic 30-document packets (20 templates crossed with five student and company combinations and rotated order), four manually specified separate holdouts, API, typed rule, authority, provider and scoring tests. Review expected IDs in lib/evaluation/cases.ts and tests/holdout/cases.ts. The fourth holdout initially failed and guided an optimizer change. These are now regression tests, not blind performance estimates.

The local production build was tested in headless Chromium with scripts/browser.mjs. The 100-case batch made 100 sequential HTTP requests to /api/context-war. Results were 100% decision accuracy, 60/60 mean evidence, 100/100 mean overall, 0% invalid responses, 31.9 ms average round trip, and 100% on the 10 decision pairs. Latency includes client scheduling and is machine-dependent. These results apply only to the controlled synthetic grammar. There are no measurements from official cases or free-form model extraction.

Scoring awards 40 for a correct decision and takes the maximum of 120 times common IDs divided by the sum of expected and submitted counts across accepted sets. Invalid answers receive zero. Counterfactual consistency is the proportion of complete labeled pairs with both expected decisions correct.

Set LIVE_TEST=1 and export OPENROUTER_API_KEY in the test environment to run the paid live test with npm test. This test changes the question to bypass local parsing. Review model classification and proof quality on fresh language before judging.

## Redesign regression

The updated provider and offline test setup passed 118 tests with one live test skipped. A randomized unseen packet was rejected offline with 503. The routing test intercepts network transport to verify the full packet and a rejected credential, without synthesizing a model decision. An unauthenticated POST to the actual OpenRouter endpoint returned 401. Model accuracy remains unmeasured.

The redesigned production app passed the browser test at desktop, tablet and phone sizes, including moving SVG points, the scheduled walkthrough, scroll-driven transitions, record expansion and the inline graph. With no API key the 100 synthetic requests averaged 58.8 ms locally. Decision accuracy and labeled-pair consistency were both 100%, mean evidence was 60/60, mean score was 100/100, and invalid response rate was 0%. These controlled fixtures do not measure real model behavior.
Production verification on db01117. A randomized correction packet returned ineligible with the two expected citations through OpenRouter in 6599.57 ms. The judging route returned eligible with D1, D3 and D5 for the demo. These checks do not establish general accuracy.
Production aeaee4e. OpenRouter sample 30 records eligible D1 D3 D5 (7.7 seconds), active backlog variant ineligible D1 D5 (5.7 seconds). Both responses returned 30 matching source texts. Randomized correction case passed.
