# Reproducible evaluation

## Final raw-packet audit

**Release status.** The 50-case live benchmark remains unmeasured. The production endpoint exposes a single server-configured provider, with no per-request model selector or billing information. The user restricted live work to that endpoint and subsequently prohibited paid models. No paid batch or redeployment was run. The existing public deployment may still incur charges if called. No production settings were changed.

### Observed production preflight

Before the no-paid-model instruction, three independent synthetic packets were sent with at most two in flight. No labeled extraction or expected decision was sent. The [saved responses](tests/final/preflight.json) are from the existing deployment, not the candidate commit. The client retained the status but discarded the error body on the failed request, so its root cause is unknown.

| Case | Production route | Observation | Evidence points | Case points | Wall time |
|---|---|---|---:|---:|---:|
| Employment and major waiver | /api/analyze | Eligible, correct three IDs, expiry missing in extraction | 60 | 100 | 6,575 ms |
| Two-hop corrected grade with injection | /api/context-war | Ineligible, correct two IDs | 60 | 100 | 7,085 ms |
| Concurrent final policies | /api/analyze | HTTP 502, no answer | 0 | 0 | 8,903 ms |

Decision accuracy and exact evidence set match were each 2/3 (66.7%). Mean evidence was 40/60 and mean case score was 66.67/100 with invalid answers scored zero. One invalid response out of three (33.3%). Mean latency was 7,521 ms and median 7,085 ms. No inference about general model accuracy follows from this small mixed-route sample. The judging route returned exactly decision and evidence. The detailed route is scored using its nested answer. Both successful proofs passed full-context ablation with all five individual removals necessary.

Only one detailed extraction was available. The five targeted document classes matched, but D10 lacked its explicit 2026-06-01 expiration. The eligibility decision on 2026-05-12 happened to be correct. The saved extraction failed the packet-level field checks. The detailed route does not expose its extracted question date, so replay uses the labeled evaluation date. The other successful response exposed no extraction and the failed response has none to evaluate. No model comparison or live consistency estimate is available.

The application default is GPT-4.1 Mini, but the deployment's exact model and actual token usage were not verified. At the catalog rates observed for that default ($0.40 per million input and $1.60 per million output tokens), an illustrative 2,000 input and 1,000 output tokens per attempt gives about $0.0072 for three single attempts or $0.0144 if all three used two attempts. This is an estimate, not a bill or cap. No further inference requests were sent after the restriction. A catalog listing for a free model does not guarantee the production server uses it.

### Separate reference benchmark

[50 scenarios](tests/final/cases.txt) were frozen in 78193ab before scoring any model on them. Each has a written rationale, explicit decision, one or more accepted proofs and 30 raw documents. The cases cover 23 eligible, 17 ineligible and 10 insufficient_info decisions. They include near namesakes, cross-company distractors, conflicting finals, branching corrections, waiver boundaries, malicious instructions, alternatives, combined records and missing data. The core records and reasoning were authored and checked individually. The remaining slots sample a shared bank of 50 campus notices without replacement per packet. These are 1,500 document positions, not 1,500 independently authored texts. No external human adjudication was performed.

| Test | Result | Scope |
|---|---|---|
| Deterministic engine with reference semantics | 50/50 decisions and exact accepted sets, 60/60 evidence, 100/100 case, zero invalid | Excludes model extraction |
| Removal of each citation with full authority frozen | 118/118 removals broke the proof | Includes three five-record proofs |
| Eight shuffles and eight paraphrases | 16/16 reference replays stable | Semantics held constant. Live extraction consistency unknown |
| Four fresh cases authored after fixes | 4/4 reference decisions and proofs | Never sent to a model |
| Raw HTTP handler without credentials | All 70 requests returned 503, no fetch calls | 50 originals, 16 variants, four fresh cases. No offline grammar coverage |

The text file contains both source material and private scoring labels. Only the generated packet field belongs on the wire. The evaluator compares target classes, attribution, normalized rule structure and operators, values, explicit references, validity dates and waiver count. It ignores arbitrary field naming, so it is a partial diagnostic. It is not a full semantic parser. Inspection of results on other providers remains pending. A successful test against reference facts does not imply successful natural-language extraction.

Proof tests retain the authority graph of the entire packet. For decisive answers they remove one ID at a time and replay the rule. For insufficient_info, obtaining null on a smaller set is too weak, so a complete uncertainty witness must survive as well. The witness check shares the engine's proof enumerator. Expected proof labels provide a separate check. Invalid, duplicate, empty, excessive or unknown citations score zero under the supplied Context War brief. Score is 40 for the decision plus the best 120 times overlap divided by the sum of citation counts. No official hidden cases were available.

### Failure handling and release checks

The first five new transport tests exposed four failures. The candidate rejects a truncated completion even when its JSON parses, padded IDs on model or input records, and inverted validity intervals. A separate test reproduced the missing expiry. The validator now recovers explicit as-of dates at the end of the question and unambiguous single-date waiver endings. The prompt distinguishes time bounds from submission deadlines. Replaying the saved extraction now restores the expiry and the original decision. A separate after-expiry counterfactual rejects eligibility. This is offline verification of validation, not proof the revised prompt fixes the model.

Six simultaneous controlled requests with deliberately interleaved responses returned 200, 200, 502, 502, 504 and 200 in input order, with no cross-request citation contamination. The test covers 429 recovery, malformed output, persistent 503 and simulated timeout. Existing retry and cancellation tests also ran. These are fault injections, not measurements of live provider capacity.

To reproduce without API spending, run `LIVE_TEST=0 npm test` and `npm run check` and `npm run lint`. For a raw-only export run `RAW_EXPORT=/tmp/veridict-packets.json node_modules/.bin/vitest run tests/integration/export-packets.test.ts`. The optional score-raw test reads previously captured numbered responses via RESULTS_DIR and never sends requests.

Release candidate d5114ac passed type checking, lint and the production build in an isolated checkout. Next.js warned about multiple workspace lockfiles. Vitest passed 214 tests. Three gated tests were skipped (live inference, packet export and external replay). The raw export was also run separately. On the isolated local production server, three 30-document offline packets covering all decision classes returned HTTP 200 application/json with exactly the two required fields and expected evidence. Duplicate input IDs returned 400 and an unseen packet without credentials returned 503. This checks the supplied brief's case_id, question and documents[{id,text}] interface. The organiser's hidden input schema remains unconfirmed.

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

## Submission verification

[Read-only benchmark report](public/benchmarks.md) summarizes the recorded runs above. No new live score was collected. In offline handler tests 20 simultaneous identical requests shared one mocked extraction. All 130 distinct case IDs from one simulated IP succeeded under a mocked provider, including requests above the 64-key sharing bound. Changing packet content, order or provider configuration caused independent calls. Expired entries and upstream 429 errors allowed new calls. The Vercel active firewall configuration lookup returned “Config not found”. This provides no guarantee against external throttling or platform protections. No paid calls or provider changes were made.

### Release 72e4e4d

TypeScript, ESLint, a production build, both browser scripts and local HTTP checks passed. Next.js warned about multiple workspace lockfiles in the isolated local build. Enabling packet export yielded 219 passing tests with two gated tests skipped (live extraction and scoring external responses). The latter needs a complete response directory. The clean build returned exact two-field answers for all three verdicts on 30-document offline examples. Missing credentials for unsupported text returned 503. Public invalid POSTs returned 400 with no-store, and the production status route reported configured. Public successful inference remains untested on this build. The supplied brief calls its input schema provisional.

All 84 expected source files matched Vercel’s manifest. The deployment excludes brief.txt and .gitignore and adds generated next-env.d.ts. No changes to application UI, navigation, animations or model settings. The static report is available at https://fleet-lagoon-eqmktee.vercel.app/benchmarks.md.

## Targeted scoring audit · engine 2942420

These are synthetic regression results against the [supplied brief](brief.txt).
No organizer test set, live inference, paid request or production deployment was used.

| [Targeted checks](tests/unit/submission.test.ts) | Baseline 40512f4 | Fixed 2942420 |
| --- | ---: | ---: |
| Search limits, independent failure, alternative routes and six-record rejection | 0/6 | 6/6 |
| Mixed uncertainty and missing policy | 2/5 | 5/5 |
| Candidate replay, including two deliberately corrupted candidate lists | 0/2 | 2/2 |
| Concurrent policies, amended terms, corrections, duplicate conflict source, schema and transport | 6/6 | 6/6 |
| Total assertions grouped by test | 8/19 | 19/19 |

The baseline checkout contains the new tests and the unchanged engine from f3194bf.
The first 16 tests ran before any fix (8 failures). Three follow-ups ran before
the uncertainty replay fix (one additional failure on the intermediate engine).
The table uses a fresh replay of all 19 against the original code. These are
test counts, not an estimated hackathon score. One failure was an incorrect
error reason for an impossible proof. Both versions refused to truncate it.

### Findings

- The engine previously expanded every branch before deciding which branches mattered. A 30-record case generated 900 × 210 candidate pairs. Another case had 7⁴ = 2,401 distinct covers. Both exceeded normal search limits. The engine now keeps the logical proof requirements, expands only relevant branches and, on either limit, searches source subsets by increasing size. It preserves full-packet authority, includes indispensable records and cuts branches that cannot cover the remaining requirements. The two cases yielded four and five unique IDs respectively. A shorter OR route and an independent disqualifier each required only two IDs.
- The exact fallback examines up to five citations with a 500,000-node budget. For at most 30 distinct sources, the include/exclude traversal across sizes 0–5 has at most 412,730 nodes before pruning (sum of 2 × binomial(31, k) − 1). This is a node bound, not a latency guarantee. Larger custom packets can exhaust the budget and return 422. The fallback returns one minimum witness, not every tie.
- A conflicting conjunct previously suppressed every missing-information alternative. A failed route plus an absent alternative now needs only C and P, versus the three-record conflict. A missing requirement under a separate policy now needs only Q. A verified waiver can serve as partial evidence if the policy is missing. The waiver-only HTTP test changed from 422 to 200 with insufficient_info and D1.
- The verifier previously tested only the first proof. It now checks candidates in order, including full-packet consistency, ID validity, replay and deletion of each citation. A null replay alone admitted an unrelated ID. Uncertainty now also requires coverage of a complete witness from the original evaluation. Both verifier defects were demonstrated by injecting bad candidate lists directly, not by a live model.
- Concurrent final rules in the same scope produced uncertainty. A conclusive failure in a separate scope still determined the verdict. Tests passed for restated policy amendments, independent policies, two successive replacements and partial student-record corrections. No authority resolver changes were needed.
- Mocked HTTP 503 followed by an empty choices array returned HTTP 502 with only an error. The next request recovered with the expected two-field answer. Existing timeout, rate-limit and malformed-response tests also passed. No provider behavior was changed.

### Organizer clarification needed

1. **No citable record.** Sections 1, 2 and 8 require relevant evidence and 1–5 distinct input IDs. They give no exception for a packet containing only noise, unverified claims and other students' records. Internally the result is unknown. The endpoint retains HTTP 422 rather than inventing an ID or returning an empty evidence array. This can score zero. Confirm whether such packets are excluded or have a special convention.
2. **Same-policy absence plus conflict.** The frozen unknown-with-conflict case expects the policy and conflicting pair. A bare absent field under that same policy supplies no independent source. We preserve this label while comparing separately documented uncertainty proofs by size. Confirm whether the policy alone is also accepted in that case and whether a waiver alone is accepted without a policy.
3. **Partial policy amendments.** The extraction contract requires a complete revised rule and explicit replacement IDs. An isolated delta in the same scope is indistinguishable from a full replacement that removes a condition. Confirm whether organizers require both original and amendment citations for inherited terms. The tests do not establish live extraction accuracy for such wording.

### Reproduction

Run `node_modules/.bin/vitest run tests/unit/submission.test.ts` at either revision.
For the full run, use `LIVE_TEST=0 RAW_EXPORT=/tmp/packets.json AUDIT_LOG=/tmp/audit.json npm test` with both provider keys unset.
The fixed run passed 238 tests across 15 files. Two optional tests were skipped
(live inference and scoring a separately supplied response directory).
The existing 200 annotated executions including repeats and permutations and
104 legacy handler requests all scored 60/60 evidence and 100/100 overall,
with zero invalid answers and no unstable annotated groups. Mean in-process
times were 0.368 ms and 1.455 ms respectively. These measurements exclude
live AI and network time. TypeScript and ESLint passed.

The isolated Next.js production build passed with a workspace lockfile
warning. Local HTTP requests to that build checked all three verdicts on
30-document packets with exact JSON equality, duplicated IDs (400) and
unsupported text without a credential (503). No Vercel request was needed.
