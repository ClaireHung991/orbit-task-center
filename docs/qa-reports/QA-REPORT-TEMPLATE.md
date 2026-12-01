# Milestone <NN> — <name>: QA report

> Template only; this is not a completed review. Create `milestone-<NN>-qa.md` only when reviewing an actual milestone. Replace bracketed fields with evidence; do not prefill passing results. Preserve initial findings and append retest history.

## Review metadata
- Milestone number and name: <number — name from document 05>
- Reviewer: <Claude Code / reviewer identity>
- Review date: <YYYY-MM-DD, timezone>
- Reviewed Git commit hash: <full implementation commit SHA>
- Implementation plan and scope: <GitHub links; Product Owner decision only if escalation applied>
- Implementation handoff: <GitHub link>
- Review state: <IN PROGRESS / COMPLETE>

## Scope and acceptance criteria
Reference documents 01–06 and the original V11 prototype as applicable. Include milestone deliverables/exit criteria and relevant test IDs from document 06. Explain any out-of-scope criteria; do not silently omit requirements.

| Criterion ID | Source / section | Acceptance criterion | Applicable scope |
|---|---|---|---|
| <ID> | <link / test ID> | <expected behavior> | <included, or exclusion with rationale> |

## Verification environment and methods
- Setup and exact test commands: <commands and prerequisites>
- Environment and data isolation: <runtime, test DB, seeded fixtures, clock/timezone>
- Browsers/devices/viewports: <versions and actual devices used>
- Provider integrations: <live or mocked; distinguish explicitly>
- Visual/interaction baseline: <V11 fixtures, screenshots, comparison method>
- Evidence locations: <redacted logs, screenshots, CI runs, or repository artifacts>

## Verification results
Use only PASS / FAIL / PARTIAL / NOT TESTED. PASS requires sufficient evidence from actual implementation or tests. Identify every unverified requirement or portion explicitly.

| Criterion ID | Verification method | Evidence / actual result | Status | Unverified portion / issue IDs |
|---|---|---|---|---|
| <ID> | <test, inspection, comparison> | <command/output or artifact link, observation> | <status> | <gap or linked issue> |

## Code review, regression, and security review
Record scope, methods, evidence, and status for each applicable review area; reference the results above. Include regressions in previously implemented behavior and visual/interaction fidelity. Explain any review area not tested.

## Issues and recommended fixes
Use stable IDs. Severity must be Critical / High / Medium / Low, following document 07.

### <QA-NN-001> — <issue title>
- Severity: <severity>
- Affected criterion and implementation location: <references>
- Reviewed commit: <SHA>
- Reproduction steps and evidence: <steps / links>
- Expected behavior: <specification reference and expectation>
- Actual behavior and impact: <observed failure>
- Recommended fix: <recommendation for Codex; do not modify implementation code during QA>
- Tracking and current state: <GitHub issue/link; open / fixed awaiting retest / verified closed>

If no issues were identified, state that only after the documented review, with its limitations.

## Retest results and regression history
Do not overwrite initial failures. Record each actual retest, or explicitly state that no retest has been performed and why.

| Retest date | Issue / criterion IDs | Fix commit | Reviewed retest commit | Method and evidence | Retest status | Regression scope and results | Remaining gaps |
|---|---|---|---|---|---|---|---|
| <date> | <IDs> | <SHA> | <SHA> | <commands / links> | <PASS / FAIL / PARTIAL / NOT TESTED> | <evidence and status> | <limitations> |

## Verification limitations
- Unverified criteria or portions: <IDs and missing evidence>
- Blocked tests and reasons: <credentials, device, environment, or other constraints>
- Mocks versus live validation: <what remains unproven>
- Required follow-up: <verification needed, responsible role, dependency>

## Final QA verdict
- Verdict: <APPROVED / APPROVED WITH MINOR ISSUES / REJECTED; leave unissued while review is in progress>
- Verdict date and reviewed implementation commit: <date / full SHA>
- Rationale and evidence: <why the conditions in document 07 are met>
- Outstanding issues and required next actions: <IDs, severity, owner>

PARTIAL or NOT TESTED requirements are not passes. Unverified required exit criteria prevent QA approval. This verdict does not replace final Product Owner approval.

## Product Owner product acceptance — separate from optional QA
Record only an actual Product Owner decision; otherwise state that acceptance is pending.

- Decision and date: <pending, or recorded decision/date>
- Approval record: <GitHub link attributable to Product Owner>
- Accepted implementation commit: <full SHA, if approved>
- Owner UAT and UI/UX approval evidence: <links>
- Disposition of remaining minor issues: <explicit decisions and follow-up>
Independent QA and this acceptance record are not routine milestone progression gates.
