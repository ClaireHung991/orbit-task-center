# Orbit V1 — coding agent instructions

## Mission
Productionize, not redesign. Deliver a private, single-user productivity web app faithful to the supplied V11 prototype. All specifications are English. Do not introduce unapproved product scope, layout, visual design or UX changes.

## Read before editing
Read README and [docs/07-development-workflow.md](docs/07-development-workflow.md), then docs/01-product-spec.md, docs/02-technical-spec.md and docs/03-business-rules.md. Read docs/04-database-schema.md before data changes, docs/05-implementation-plan.md before selecting work, docs/06-testing-criteria.md before implementation or review, and design/design-system.md plus the original HTML before UI work.

## Authority and conflict handling
Approved business rules in 03 override conflicting prototype behavior. The untouched design/prototype-v11.html is authoritative for effective visuals, IA, interaction and UX wherever no explicit approved change exists. Technical spec governs architecture; schema governs persistence; design tokens are derived aids, not replacement authority. If documents conflict or a product decision is absent, report it and seek owner approval before materially changing behavior. Do not silently implement a proposal marked open. Minor internal implementation decisions are delegated; document them in the PR or decision log.

## Assigned responsibilities
Follow [the autonomous development workflow](docs/07-development-workflow.md). Codex owns implementation, database work, all applicable automated/browser/visual/interaction/security testing, self-review, fixes, documentation, and Git delivery. Claude Code provides optional independent QA only when the Product Owner requests it and must not change implementation code during QA. Track evidence and milestone state in `docs/development-progress.md`. Independent QA and routine Product Owner plan/milestone approvals are not progression gates. Escalate only under document 07's explicit rules; final product acceptance remains with the Product Owner.

## Engineering rules
- Next.js, React, TypeScript, Supabase PostgreSQL/Auth/Realtime/Cron/Edge Functions, Vercel; OpenAI API; private GitHub; online only. Use CSS tokens, selective shadcn/ui, dnd-kit or preserve equivalent V11 interaction if library cannot match; TanStack Query, Zod, Vitest, Playwright are recommended implementation tools.
- Keep domain logic separate from rendering and external adapters. Use typed, validated boundaries and transactional writes for multi-row operations. No secrets in client code, repository, screenshots, logs, or exports. Enforce owner allowlist and RLS on every access path, not merely login UI. No service-role key in browser.
- Write versioned migrations; never reset a live database, replace real data with demo data, or run destructive migration/import without explicit authorization and recoverable backup. Use isolated test data. Hard delete only through approved product flows.
- Preserve V11 UI/UX including drag behavior, keyboard shortcuts, responsive layouts, date/time pickers, states and feedback. Do not substitute stock components visually. Test on desktop and mobile; capture visual baselines from the original HTML. Approved behavior changes may require targeted UI additions, not redesign.
- Implement one milestone at a time. Before coding, report scope, dependencies, potential conflicts and tests. After coding, run lint/typecheck, relevant unit/integration/E2E checks; report results, remaining risks, changed files and any deviation. Never claim unrun tests passed. Proceed automatically through milestones where dependencies permit after testing and self-review. Commit and push completed work as authorized; do not force-push, rewrite history, deploy to production, or change production credentials without required authorization.
- No offline database, external MCP, browser extension, iOS Shortcut capture, RAG or multi-user onboarding in V1. No unapproved external writes.

## First session
Codex: review all specs and the prototype, identify blockers and open items, and propose a milestone-1 implementation plan and test strategy. Claude Code: read the specifications and workflow, then independently review an implemented milestone when one is ready; do not treat this handoff as an instruction to implement or fabricate QA results. Inspect current implementation and progress before selecting the earliest incomplete milestone. Continue implementation autonomously; do not stop at planning. Do not assume the initial handoff status is current.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
