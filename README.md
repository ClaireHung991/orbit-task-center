# Orbit V1 — development handoff

Orbit is a personal productivity hub: task planning, project boards, reusable links, read-only Google Calendar, reminders and reviewed AI task capture. The repository contains the approved specifications and an in-progress application. See [local setup](docs/local-setup.md) and [development progress](docs/development-progress.md) for verified capabilities and limitations. It is not production-ready.

## Start here
1. Use this repository as the source of truth. Keep the original prototype unchanged. Follow [local setup](docs/local-setup.md) to run the application.
2. Open the repository in Codex or Claude Code. Read `AGENTS.md`; if Claude Code does not automatically load it, create a root `CLAUDE.md` containing `@AGENTS.md` or explicitly direct it to read AGENTS.md. Maintain instructions only in AGENTS.md.
3. Ask Codex to review the documents and propose the Milestone 1 plan, including open items and environment setup. Codex implements, tests, self-reviews, fixes, and progresses autonomously. Claude Code independent QA is optional when requested; final product acceptance remains with the Product Owner. Follow [the development workflow](docs/07-development-workflow.md); implement and verify incrementally without routine approval pauses.
4. Provision your own Supabase, Google OAuth, Vercel and OpenAI credentials when needed. Never commit credentials. Free tiers first; verify current quotas, inactivity policies, OAuth token lifetime and pricing before launch.

## Document map
| File | Purpose |
|---|---|
| AGENTS.md | Shared agent instructions |
| docs/01-product-spec.md | Product scope and UI requirements |
| docs/02-technical-spec.md | Architecture, integrations, security |
| docs/03-business-rules.md | Approved decisions and edge cases |
| docs/04-database-schema.md | Proposed physical schema and integrity |
| docs/05-implementation-plan.md | Incremental milestones and gates |
| docs/06-testing-criteria.md | Verification and acceptance |
| [docs/07-development-workflow.md](docs/07-development-workflow.md) | Autonomous roles, escalation rules, optional independent QA, and evidence |
| [docs/qa-reports/QA-REPORT-TEMPLATE.md](docs/qa-reports/QA-REPORT-TEMPLATE.md) | Reusable QA report template; actual milestone reports belong in docs/qa-reports/ |
| [docs/development-progress.md](docs/development-progress.md) | Current milestone status, test evidence, blockers, and commits |
| design/prototype-v11.html | Original authoritative UI/UX reference |
| design/design-system.md | Derived design guidance |
| design/tokens.css | Extracted semantic tokens |
| design/favicon.png | Original embedded favicon |

## Status
Autonomous implementation is in progress. See [development-progress.md](docs/development-progress.md) for milestone status, executed checks, and external setup blockers. The original prototype remains unchanged and uses simulated data; its demo logic is not used as production persistence. Newly approved project-section, screen-visibility, and reminder policies are recorded in the business rules.

## Suggested first prompt
> Read AGENTS.md and all referenced files, inspect the V11 prototype, identify conflicts and outstanding implementation decisions, and propose the Milestone 1 plan with acceptance tests. Preserve UI/UX fidelity and approved business rules. Begin the earliest incomplete milestone and progress autonomously under document 07. Escalate material product changes and external setup needs; do not deploy to production or write secrets.
