# Orbit V1 — coding agent instructions

## Mission
Productionize, not redesign. Deliver a private, single-user productivity web app faithful to the supplied V11 prototype. All specifications are English. Do not introduce unapproved product scope, layout, visual design or UX changes.

## Read before editing
Read README and docs/01-product-spec.md, docs/02-technical-spec.md and docs/03-business-rules.md. Read docs/04-database-schema.md before data changes, docs/05-implementation-plan.md before selecting work, docs/06-testing-criteria.md before implementation or review, and design/design-system.md plus the original HTML before UI work.

## Authority and conflict handling
Approved business rules in 03 override conflicting prototype behavior. The untouched design/prototype-v11.html is authoritative for effective visuals, IA, interaction and UX wherever no explicit approved change exists. Technical spec governs architecture; schema governs persistence; design tokens are derived aids, not replacement authority. If documents conflict or a product decision is absent, report it and seek owner approval before materially changing behavior. Do not silently implement a proposal marked open. Minor internal implementation decisions are delegated; document them in the PR or decision log.

## Engineering rules
- Next.js, React, TypeScript, Supabase PostgreSQL/Auth/Realtime/Cron/Edge Functions, Vercel; OpenAI API; private GitHub; online only. Use CSS tokens, selective shadcn/ui, dnd-kit or preserve equivalent V11 interaction if library cannot match; TanStack Query, Zod, Vitest, Playwright are recommended implementation tools.
- Keep domain logic separate from rendering and external adapters. Use typed, validated boundaries and transactional writes for multi-row operations. No secrets in client code, repository, screenshots, logs, or exports. Enforce owner allowlist and RLS on every access path, not merely login UI. No service-role key in browser.
- Write versioned migrations; never reset a live database, replace real data with demo data, or run destructive migration/import without explicit authorization and recoverable backup. Use isolated test data. Hard delete only through approved product flows.
- Preserve V11 UI/UX including drag behavior, keyboard shortcuts, responsive layouts, date/time pickers, states and feedback. Do not substitute stock components visually. Test on desktop and mobile; capture visual baselines from the original HTML. Approved behavior changes may require targeted UI additions, not redesign.
- Implement one milestone at a time. Before coding, report scope, dependencies, potential conflicts and tests. After coding, run lint/typecheck, relevant unit/integration/E2E checks; report results, remaining risks, changed files and any deviation. Never claim unrun tests passed. Do not advance past owner UAT gate unless asked. Commit only when authorized; never push/deploy or change production credentials without permission.
- No offline database, external MCP, browser extension, iOS Shortcut capture, RAG or multi-user onboarding in V1. No unapproved external writes.

## First session
Review all specs and the prototype, identify blockers and open items, propose a milestone-1 implementation plan and test strategy. Do not implement the whole application in one pass. No application code or infrastructure has been provisioned by this handoff.
