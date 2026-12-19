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
