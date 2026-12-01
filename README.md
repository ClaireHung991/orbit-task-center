# Orbit V1 — development handoff

Orbit is a personal productivity hub: task planning, project boards, reusable links, read-only Google Calendar, reminders and reviewed AI task capture. This package is a specification and reference bundle, not a runnable production app.

## Start here
1. Put these files in a private GitHub repository. Keep the original prototype unchanged.
2. Open the repository in Codex or Claude Code. Read `AGENTS.md`; if Claude Code does not automatically load it, create a root `CLAUDE.md` containing `@AGENTS.md` or explicitly direct it to read AGENTS.md. Maintain instructions only in AGENTS.md.
3. Ask Codex to review the documents and propose the Milestone 1 plan, including open items and environment setup. Obtain Product Owner plan approval before implementation; use Claude Code for independent QA and retesting, followed by final Product Owner acceptance. Follow [the development workflow](docs/07-development-workflow.md); do not request a full build in one step.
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
| [docs/07-development-workflow.md](docs/07-development-workflow.md) | Roles, milestone approvals, independent QA, and evidence |
| [docs/qa-reports/QA-REPORT-TEMPLATE.md](docs/qa-reports/QA-REPORT-TEMPLATE.md) | Reusable QA report template; actual milestone reports belong in docs/qa-reports/ |
| design/prototype-v11.html | Original authoritative UI/UX reference |
| design/design-system.md | Derived design guidance |
| design/tokens.css | Extracted semantic tokens |
| design/favicon.png | Original embedded favicon |

## Status
All 16 discovery decision groups are confirmed. Some implementation choices and prototype gaps remain explicitly open (see business rules). No production code, migrations, live services or browser regression tests are delivered here. The original prototype uses localStorage and simulated calendar/AI data; do not ship these simulations as live features. The standalone earlier design-system files were not supplied in this session; the derived references are based on the actual V11 HTML.

## Suggested first prompt
> Read AGENTS.md and all referenced files, inspect the V11 prototype, identify conflicts and outstanding implementation decisions, and propose the Milestone 1 plan with acceptance tests. Preserve UI/UX fidelity and approved business rules. Do not provision production services, write secrets, or implement later milestones without my approval.
