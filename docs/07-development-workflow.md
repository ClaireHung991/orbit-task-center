# Development and independent QA workflow

## Purpose and authority
Productionize, not redesign. This workflow defines responsibilities, evidence, and approval gates; it does not replace or expand approved product or technical specifications. Preserve V11 visual design, UX, and interaction fidelity. Follow the authority and conflict rules in [AGENTS.md](../AGENTS.md); escalate unresolved product decisions to the Product Owner before dependent implementation.

GitHub is the single source of truth for code, specifications, development progress, and QA reports. Record approved plans, implementation handoffs, QA findings, retests, and Product Owner decisions in repository documents or linked GitHub issues/PRs. Approval records must identify the milestone, approved scope or reviewed commit, date, and Product Owner decision. This project-record role does not change Supabase's authority for application data or Google's authority for calendar events.

## Roles and responsibilities
| Role | Responsibilities |
|---|---|
| Codex — Primary Software Engineer | Propose implementation plans; implement approved scope; perform automated testing; fix reported bugs; update technical documentation; provide reproducible handoff evidence. |
| Claude Code — Independent QA Engineer and Code Reviewer | Independently perform acceptance testing, code review, regression testing, and security review; report issues and limitations; retest fixes. Must not modify implementation code during QA. Record recommended fixes for Codex instead. QA reports and review comments are permitted QA outputs. |
| Product Owner | Decide product questions; approve implementation plans and UI/UX changes; perform owner UAT and give final milestone acceptance. |

Coding agents must follow their assigned responsibilities. Codex's implementation report is a handoff, not independent QA approval; Claude Code's verdict is not Product Owner acceptance.

## Milestone sequence
Use the milestone names, deliverables, and exit criteria in [05 — Implementation plan](05-implementation-plan.md). Apply this sequence to each milestone:

1. Codex reviews the specifications and proposes a plan identifying scope, dependencies, open decisions, acceptance criteria, tests, and risks.
2. The Product Owner approves the plan before implementation starts. Record the approval in GitHub.
3. Codex implements only the approved milestone, runs relevant automated tests and milestone checks, updates technical documentation, and supplies the implementation report required by document 05. Identify the exact commit ready for QA, setup/test commands, environment, evidence, and known limitations.
4. Claude Code independently inspects the actual implementation at that commit and verifies it against the specifications and acceptance criteria. Run applicable tests and review code; do not rely solely on Codex's completion report.
5. Claude Code records findings and a verdict in the milestone QA report.
6. Codex fixes reported issues and updates tests and documentation as needed. Reference issue IDs and fix commits; escalate changes requiring new product or UI/UX decisions to the Product Owner.
7. Claude Code retests the fixes and performs relevant regression testing. Update the same report with reviewed fix commits, evidence, remaining issues, and the current verdict, preserving earlier findings and retest history. Repeat steps 6–7 as needed.
8. The Product Owner reviews QA evidence and remaining limitations, completes owner UAT, and records final approval against the reviewed implementation commit. A QA verdict alone never authorizes milestone acceptance.
9. Proceed to the next milestone only after explicit Product Owner approval. A rejected QA verdict requires remediation and repeat QA before final acceptance. Any later implementation change must receive applicable retesting before it is covered by acceptance.

Existing authorization requirements for commits, pushes, production provisioning, deployment, credentials, and destructive operations remain in effect. Workflow approval does not itself authorize those operations.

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

Use severity based on observed impact, not convenience. PARTIAL and NOT TESTED are not passes. A report still in progress must say that no final verdict has been issued. The Product Owner records final acceptance separately from the QA verdict, including disposition of any remaining minor issues. No QA verdict replaces final Product Owner approval.
