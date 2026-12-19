# Reproducible evaluation

npm test ran 116 passing tests plus one skipped live test. The suite includes 100 synthetic 30-document packets (20 templates crossed with five student and company combinations and rotated order), four manually specified separate holdouts, API, typed rule, authority, provider and scoring tests. Review expected IDs in lib/evaluation/cases.ts and tests/holdout/cases.ts. The fourth holdout initially failed and guided an optimizer change. These are now regression tests, not blind performance estimates.

The local production build was tested in headless Chromium with scripts/browser.mjs. The 100-case batch made 100 sequential HTTP requests to /api/context-war. Results were 100% decision accuracy, 60/60 mean evidence, 100/100 mean overall, 0% invalid responses, 31.9 ms average round trip, and 100% on the 10 decision pairs. Latency includes client scheduling and is machine-dependent. These results apply only to the controlled synthetic grammar. There are no measurements from official cases or free-form model extraction.

Scoring awards 40 for a correct decision and takes the maximum of 120 times common IDs divided by the sum of expected and submitted counts across accepted sets. Invalid answers receive zero. Counterfactual consistency is the proportion of complete labeled pairs with both expected decisions correct.

Set LIVE_TEST=1 and export OPENROUTER_API_KEY in the test environment to run the paid live test with npm test. This test changes the question to bypass local parsing. Review model classification and proof quality on fresh language before judging.

## Redesign regression

The updated provider and offline test setup passed 118 tests with one live test skipped. A randomized unseen packet was rejected offline with 503. The routing test intercepts network transport to verify the full packet and a rejected credential, without synthesizing a model decision. An unauthenticated POST to the actual OpenRouter endpoint returned 401. Model accuracy remains unmeasured.

The redesigned production app passed the browser test at desktop, tablet and phone sizes, including moving SVG points, the scheduled walkthrough, scroll-driven transitions, record expansion and the inline graph. With no API key the 100 synthetic requests averaged 58.8 ms locally. Decision accuracy and labeled-pair consistency were both 100%, mean evidence was 60/60, mean score was 100/100, and invalid response rate was 0%. These controlled fixtures do not measure real model behavior.
Production verification on db01117. A randomized correction packet returned ineligible with the two expected citations through OpenRouter in 6599.57 ms. The judging route returned eligible with D1, D3 and D5 for the demo. These checks do not establish general accuracy.
Production aeaee4e. OpenRouter sample 30 records eligible D1 D3 D5 (7.7 seconds), active backlog variant ineligible D1 D5 (5.7 seconds). Both responses returned 30 matching source texts. Randomized correction case passed.
