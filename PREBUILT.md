# Component and development disclosures

VERIDICT uses a pre-existing Next.js and React toolchain, TypeScript, Zod for
runtime validation, React Flow for graphs, Lucide for icons, Motion and GSAP
for animation, and packaged Geist, DM Sans and Instrument Serif fonts.
The npm manifest and lockfile record direct and transitive dependencies,
including Recharts and Tailwind tooling. Tests use Vitest and Playwright Core.

The existing VERIDICT application, assets, test data and engine were retained
for this submission pass. The repository contains the project-specific
extraction prompt, OpenRouter client, authority and correction rules, proof
search, verifier, API handlers, UI and synthetic tests. OpenRouter and its
upstream model perform language extraction on configured deployments.
There is no bundled trained model. The local grammar covers limited cases.

Codex assisted development, testing, documentation and synthetic case creation.
Leonxlnx/taste-skill supplied design guidance during development. The botanical
WebP illustrations are generated assets. The user supplied design references
and the task brief. See PROMPTS.md for iteration history and EVALUATION.md
for the distinction between reference semantics and live extraction.
