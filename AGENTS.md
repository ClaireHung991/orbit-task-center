# Orbit V1 — coding agent instructions

## Mission
Productionize, not redesign. Deliver a private, single-user productivity web app faithful to the supplied V11 prototype. All specifications are English. Do not introduce unapproved product scope, layout, visual design or UX changes.

## Read before editing
Read README and [docs/07-development-workflow.md](docs/07-development-workflow.md), then docs/01-product-spec.md, docs/02-technical-spec.md and docs/03-business-rules.md. Read docs/04-database-schema.md before data changes, docs/05-implementation-plan.md before selecting work, docs/06-testing-criteria.md before implementation or review, and design/design-system.md plus the original HTML before UI work.

## Authority and conflict handling
Approved business rules in 03 override conflicting prototype behavior. The untouched design/prototype-v11.html is authoritative for effective visuals, IA, interaction and UX wherever no explicit approved change exists. Technical spec governs architecture; schema governs persistence; design tokens are derived aids, not replacement authority. If documents conflict or a product decision is absent, report it and seek owner approval before materially changing behavior. Do not silently implement a proposal marked open. Minor internal implementation decisions are delegated; document them in the PR or decision log.

## Assigned responsibilities
Follow [the development and independent QA workflow](docs/07-development-workflow.md). Codex is the Primary Software Engineer for implementation, automated tests, bug fixes, and technical documentation. Claude Code is the Independent QA Engineer and Code Reviewer for acceptance, regression, security, and code review; it must not modify implementation code during QA. Claude Code records evidence, issues, and retests under `docs/qa-reports/`. The Product Owner approves plans, product/UI/UX decisions, and final milestone acceptance. GitHub is the single source of truth for project records. QA must examine actual implementation and test evidence, not merely Codex reports; QA approval never replaces Product Owner approval.

## Engineering rules
- Next.js, React, TypeScript, Supabase PostgreSQL/Auth/Realtime/Cron/Edge Functions, Vercel; OpenAI API; private GitHub; online only. Use CSS tokens, selective shadcn/ui, dnd-kit or preserve equivalent V11 interaction if library cannot match; TanStack Query, Zod, Vitest, Playwright are recommended implementation tools.
- Keep domain logic separate from rendering and external adapters. Use typed, validated boundaries and transactional writes for multi-row operations. No secrets in client code, repository, screenshots, logs, or exports. Enforce owner allowlist and RLS on every access path, not merely login UI. No service-role key in browser.
- Write versioned migrations; never reset a live database, replace real data with demo data, or run destructive migration/import without explicit authorization and recoverable backup. Use isolated test data. Hard delete only through approved product flows.
- Preserve V11 UI/UX including drag behavior, keyboard shortcuts, responsive layouts, date/time pickers, states and feedback. Do not substitute stock components visually. Test on desktop and mobile; capture visual baselines from the original HTML. Approved behavior changes may require targeted UI additions, not redesign.
- Implement one milestone at a time. Before coding, report scope, dependencies, potential conflicts and tests. After coding, run lint/typecheck, relevant unit/integration/E2E checks; report results, remaining risks, changed files and any deviation. Never claim unrun tests passed. Do not begin implementation before Product Owner plan approval or advance to the next milestone before independent QA, retesting as needed, and final Product Owner approval. Commit only when authorized; never push/deploy or change production credentials without permission.
- No offline database, external MCP, browser extension, iOS Shortcut capture, RAG or multi-user onboarding in V1. No unapproved external writes.

## First session
Codex: review all specs and the prototype, identify blockers and open items, and propose a milestone-1 implementation plan and test strategy. Claude Code: read the specifications and workflow, then independently review an implemented milestone when one is ready; do not treat this handoff as an instruction to implement or fabricate QA results. Do not implement the whole application in one pass. No application code or infrastructure has been provisioned by this handoff.
