# Implementation plan

Each milestone follows [07 — Autonomous development and optional independent QA workflow](07-development-workflow.md): Codex reviews specifications, plans, implements, tests, self-reviews, fixes, records evidence, commits, and proceeds automatically where dependencies permit. Claude Code QA is optional at the Product Owner's request. Retain all deliverables, exit criteria, and applicable owner UAT evidence; routine plan/milestone approvals are not development gates. Escalate only under document 07. Use separate dev/test/prod environments as practical. No production provisioning/deploy without required authorization.

| Milestone | Deliverables | Exit criteria |
|---|---|---|
| 1 Foundation | Next.js/TS scaffold, CSS tokens and app shell baseline, Supabase migrations/RLS/auth allowlist, env template, test harness, private repo setup instructions | Owner login works, non-owner denied, clean migration on test DB, design shell matches reference, lint/typecheck/tests pass |
| 2 Task management | Task CRUD, completion/restore/delete, Inbox/Home/Today/Upcoming/Completed, date/time editor, daily/overdue rank logic, realtime and error handling | Data persists across sessions/devices; all core rule tests and visual/drag UAT pass |
| 3 Projects & labels | Project/section CRUD and archive/restore/delete, section/task drag, label management and filters, scoped rank transactions | Correct ordering, cascades, counts, archive and no hidden tasks; owner resolves unsectioned/final section behavior |
| 4 Resource hub | Manual editor, normalized duplicate prevention, placement CRUD and ordering, archive/restore/delete | Shared edits propagate, placements independent, no auto metadata or duplicate records |
| 5 Calendar | Separate OAuth, read-only calendar adapter/cache, sync cadence, filters, timeline lanes/event detail | Real sandbox calendar test, recurrence/all-day/DST/cancellation/failure/disconnect checks; no Google writes |
| 6 PWA & reminders | Manifest/icon/service worker, notification settings/subscriptions, scheduler/worker, delivery generation/retries, automatic timezone | Actual supported iPhone and desktop push smoke test, date-only silent, retries and travel rules tested; free-tier limitations documented |
| 7 AI capture | Text/voice transcription, structured parse, review editor, validation, errors | No write before save, valid existing project matching/Inbox fallback, date and bilingual input samples, manual fallback |
| 8 Readiness | Backup export/import, security/reliability regression, cross-device UAT, setup/deploy docs | Restore rehearsal, full regression report, visual comparison, owner approval before release |

Foundation schema may include later tables or incremental migrations; choose with agent. Build reminder storage/UI earlier than dispatcher so task editor data is durable. Calendar and AI external provider tests may be mocked until user provisions credentials; clearly distinguish mocks from live validation. Capture baseline screenshots before UI implementation using the original HTML and deterministic fixtures/date. Do not modify reference file.

## Milestone report template
Scope / decisions / files changed / migrations / tests run and results / visual evidence / unresolved items / security or cost risks / user UAT checklist / recommended next step. Record implementation decisions in PR or docs/decision-log.md only as needed; never override approved spec silently.
