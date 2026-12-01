# Autonomous development and optional independent QA workflow

## Purpose and authority
Productionize, not redesign. This workflow defines responsibilities, evidence, and approval gates; it does not replace or expand approved product or technical specifications. Preserve V11 visual design, UX, and interaction fidelity. Follow the authority and conflict rules in [AGENTS.md](../AGENTS.md); escalate unresolved product decisions to the Product Owner before dependent implementation.

GitHub is the single source of truth for code, specifications, development progress, and QA reports. Record implementation plans, handoffs, self-test evidence, optional QA findings, retests, and Product Owner decisions in repository documents or linked GitHub issues/PRs. When an escalation or final product acceptance requires approval, its record must identify the scope or reviewed commit, date, and Product Owner decision. Routine implementation plans and milestone progression require no separate approval. This project-record role does not change Supabase's authority for application data or Google's authority for calendar events.

## Roles and responsibilities
| Role | Responsibilities |
|---|---|
| Codex — Primary Software Engineer | Autonomous planning, implementation, database migrations, automated/browser/visual/interaction testing, self code review, security review, debugging, regression testing, technical documentation, and Git delivery. |
| Claude Code — Optional Independent QA Engineer and Code Reviewer | At the Product Owner's request, independently review and test implementation, report findings, and retest fixes. Do not modify implementation code during QA. |
| Product Owner | Product/business decisions, material UI/UX approval, external account setup and permissions, additional costs, actual usage feedback, and final product acceptance. |

GitHub is the source of truth for development progress and evidence. Codex self-review is not independent QA. Independent QA is optional and is not a milestone or batch gate.

## Autonomous milestone sequence
Retain the scope, dependencies, deliverables, and acceptance criteria in [05 — Implementation plan](05-implementation-plan.md).

1. Review specifications and record an internal implementation plan.
2. Implement the milestone, making routine engineering decisions autonomously.
3. Execute applicable functional, unit, integration, E2E, visual, interaction, security, regression, lint, typecheck, and build checks.
4. Self-review code, investigate failures, fix issues, and repeat affected tests and regression tests.
5. Verify acceptance criteria and record evidence, limitations, decisions, and remaining work in [development-progress.md](development-progress.md).
6. Commit and push completed work using the established branch workflow, without force pushes or history rewriting.
7. Proceed automatically to the next milestone where dependencies permit. No routine plan, milestone, batch, or independent QA approval is required.

Mark a milestone COMPLETED only when required functionality is implemented, applicable acceptance criteria and tests are verified, no known Critical/High defects remain in scope, applicable visual/UX fidelity is verified, evidence is documented, and changes are committed. Mark unavailable required functionality BLOCKED or NOT TESTED; never substitute mocks for live verification. Continue independent work while blocked, but do not build dependent functionality on unresolved Critical/High defects.

## Escalations and progress records
Request Product Owner input only for external accounts/credentials/permissions, additional financial costs, changes to approved requirements or business rules, material V11 design/UX changes, significant unresolved specification conflicts, destructive or irreversible actions outside approved requirements, or a critical technical blocker preventing meaningful progress. Consolidate questions and give clear setup steps. Never request secrets through chat or commit them.

Routine architecture, file organization, compatible libraries, API details, tests, fixes, query optimization, performance improvements, and refactoring are delegated to Codex. Do not deploy to production or merge protected branches without required authorization.

Maintain `docs/development-progress.md` with each milestone's NOT STARTED / IN PROGRESS / COMPLETED / BLOCKED status, functionality, remaining tasks, executed tests, acceptance evidence, decisions, known issues, dependencies, limitations, Product Owner actions, and commit references. Final product acceptance remains with the Product Owner. Existing owner UAT and real-device requirements remain acceptance evidence; they do not create routine approval gates between development milestones.

## Optional independent QA
When requested by the Product Owner, Claude Code independently reviews the actual implementation and test evidence, records findings using the existing template, and retests Codex fixes. Codex verifies reported issues, fixes confirmed defects, and documents regression results. Preserve findings and retest history. A QA verdict applies to the reviewed commit and scope; it is neither a mandatory progression gate nor final product acceptance.

## QA basis and evidence
Review applicable requirements using these authoritative references, without duplicating their specifications:

- [01 — Product specification](01-product-spec.md): scope, screens, and approved UI changes.
- [02 — Technical specification](02-technical-spec.md): architecture, integrations, and security.
- [03 — Business rules](03-business-rules.md): approved behavior and unresolved decisions.
- [04 — Database schema](04-database-schema.md): integrity, access controls, and security policies; compare against actual migrations/RLS when implemented.
- [05 — Implementation plan](05-implementation-plan.md): milestone deliverables and exit criteria.
- [06 — Testing and acceptance criteria](06-testing-criteria.md): applicable test IDs, automated checks, visual protocol, and live-verification requirements.
- [Original Orbit V11 prototype](../design/prototype-v11.html): effective visual design, UX, and interactions, with [derived design guidance](../design/design-system.md) as an aid.

Map each applicable acceptance criterion to its source, verification method, evidence, and status. Explain exclusions from scope. Evidence should identify the reviewed commit, commands and results, environment/browser/device, fixtures, and relevant logs, screenshots, or reproducible observations. Review security boundaries and regression impact as applicable to the milestone. Keep secrets and private user data out of reports and artifacts; use isolated test data and redact evidence.

Follow document 06's unit, integration, E2E, lint/typecheck/build, visual, interaction, and device checks as applicable. Mocks do not establish live provider success. Missing credentials, devices, environments, or baseline evidence must be documented as limitations, with affected requirements explicitly unverified. Never mark a requirement PASS without sufficient actual evidence.

| Test status | Meaning |
|---|---|
| PASS | Sufficient evidence confirms the applicable requirement. |
| FAIL | Evidence shows the requirement is not met. |
| PARTIAL | Only part of the requirement is verified; identify the unverified portion. |
| NOT TESTED | No sufficient verification was performed; state why and what is needed. |

## QA reports and decisions
Store reports in `docs/qa-reports/`, named `milestone-01-qa.md`, `milestone-02-qa.md`, and so on. Use [QA-REPORT-TEMPLATE.md](qa-reports/QA-REPORT-TEMPLATE.md) only when an actual review begins; do not create fictitious results or reports for unreviewed milestones.

Every report must include milestone number/name, reviewed Git commit hash, review date, acceptance criteria, verification methods/evidence, test statuses, issues and severity, recommended fixes, retest results, verification limitations, and a final QA verdict. Assign stable issue IDs so fixes and retests are traceable.

| Severity | Guidance |
|---|---|
| Critical | Severe security exposure, data loss, or a comparable release-blocking failure. |
| High | Major required behavior or security control fails; milestone exit is blocked. |
| Medium | Material defect in an applicable requirement with narrower impact. |
| Low | Minor defect with limited impact and no material security, data-integrity, or required-flow failure. |

| Final QA verdict | Conditions |
|---|---|
| APPROVED | All applicable acceptance criteria have sufficient passing evidence; no unresolved issues or verification gaps remain. |
| APPROVED WITH MINOR ISSUES | Only documented Low-severity issues remain; required exit criteria are verified, with no material security or data-integrity concerns. List remaining issues for explicit Product Owner disposition. |
| REJECTED | Blocking defects or insufficient evidence prevent acceptance, including unverified required exit criteria. State what fixes or verification are needed. |

Use severity based on observed impact, not convenience. PARTIAL and NOT TESTED are not passes. A report still in progress must say that no final verdict has been issued. The Product Owner records final product acceptance separately from the QA verdict, including disposition of remaining issues. No QA verdict replaces final product acceptance or creates a routine milestone approval gate.
