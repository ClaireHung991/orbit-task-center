# Development progress

## Current state — 2026-12-02 (Asia/Singapore)
Initial inspection at `78ccf7e2bfc2155d1b3397f9d8f44e493abb6173` found a specification/reference bundle, with no application or prior executed tests. Autonomous workflow and Product Owner clarifications were committed in `ae61577`. Implementation now exists, but **no milestone is accepted as COMPLETED and the application is not production-ready**. No production services were provisioned or deployed.

| Milestone | Status | Implemented | Remaining / blocked acceptance |
|---|---|---|---|
| 1 Foundation | BLOCKED | Next.js/React/TypeScript scaffold, V11-derived tokens/icons/favicon, protected routes and Google OAuth flow, bound-owner database provisioning/RLS, isolated PostgreSQL and browser harnesses, environment template | No Supabase/Google development configuration exists. Actual owner login, non-owner OAuth denial, hosted database migration and realtime authorization/delivery are NOT TESTED. Shell geometry is checked, not full visual fidelity. |
| 2 Task management | IN PROGRESS | Transactional create/edit/complete/restore/delete, stale-write rejection, priority/date/section ordering RPC, Home/Inbox/Today/Upcoming/Completed views, pointer cross-date drag, independent reminder storage, private realtime invalidation wiring and reconnect/foreground refetch | Live cross-device persistence/sync; full V11 custom picker/editor parity; completed-history grouping/filter controls; broader drag/regression coverage and real touch-device validation. |
| 3 Projects & labels | IN PROGRESS | Atomic project/default section creation; edit/archive/restore/delete; sections with final-section safeguard; transactional section ordering; labels create/rename/delete/detail/filter; project search and archive filter | Complete browser coverage for project/section/label workflows; visual/interaction parity and cross-section/section-drag acceptance; project sidebar ordering. No silent unsectioned tasks. |
| 4 Resource hub | IN PROGRESS | Manual URL/name/icon editor, normalized duplicate rejection, shared placements, archive/restore/delete, Home/project resource chips | Placement drag/reordering and complete visual/interaction verification; expanded duplicate-reuse flow. Live persistence remains unverified. |
| 5 Calendar | NOT STARTED | No simulated live calendar shipped | Separate Google read-only consent, sandbox account/calendar, adapter/cache/security and live integration tests required. |
| 6 PWA & reminders | IN PROGRESS | Independent date-only/timed reminder persistence; generation changes; completion/archive suppression; foreground timezone reporting; earlier DST fold / next-valid-time gap resolution | Manifest/service worker, protected push subscriptions, worker/Cron/delivery retry implementation, real supported desktop/iPhone push smoke tests. No push delivery is claimed. |
| 7 AI capture | NOT STARTED | No simulated AI parser shipped | Server-only OpenAI configuration, spending authorization, transcription/structured parsing/review UI and tests required. |
| 8 Readiness | NOT STARTED | Basic HTTP security headers, mutation-origin/body-size checks, dependency lockfile and local checks | Backup/restore, full security/reliability regression, complete visual/UX parity, real-device UAT, deployment documentation and final product acceptance. |

## Execution and evidence
Final local run on 2026-12-02: `npm run lint` PASS (no warnings), `npm run typecheck` PASS, `npm test` **19 passed**, `npm run build` PASS, and `npm run test:e2e` **26 passed / 2 skipped / 0 failed**. Tests operate only on isolated fixtures; no user data or live services were used. Screenshot evidence: [desktop implementation](evidence/foundation/desktop-implementation-shell.png), [desktop V11](evidence/foundation/desktop-v11-reference.png), [mobile WebKit implementation](evidence/foundation/mobile-webkit-implementation-shell.png), [mobile WebKit V11](evidence/foundation/mobile-webkit-v11-reference.png). The snapshots intentionally expose remaining differences; they are not full visual acceptance.

- Unit/domain checks cover calendar-date validity, timezone/date boundaries, priority ordering, safe URL normalization, request-origin enforcement, body-size limits, and production HTTPS configuration.
- PGlite runs the actual SQL migrations and RPCs against embedded PostgreSQL. Its minimal `auth.users`/`auth.uid` and realtime message functions are test substitutes, not the Supabase Auth/Realtime services. Tests exercise verified Google owner binding, non-owner/anonymous denial, direct-write denial, RLS, atomic project creation, completion/restore/version checks, cascades, priority movement, independent reminders, DST resolution, URL duplicates, resource lifecycle, and private notification authorization.
- Playwright tests actual unauthenticated Next.js routes. Authenticated UI scenarios use a separate Vite component harness with intercepted HTTP responses. They validate UI behavior, not frontend-to-live-database integration. The harness is under `tests/`, never exposed by the production app, and disables Supabase configuration.
- Browser matrix: installed Chrome and downloaded Playwright WebKit, desktop and emulated iPhone viewports. The pointer-drag test is skipped for the two mobile-emulation projects; these skips do not establish touch drag or physical-device behavior.
- The V11 reference file remains unchanged. Visual tests freeze time at 2026-12-01 12:00 Asia/Singapore and use equivalent empty data in isolated browser contexts. They compare root font size, background, home heading size and desktop sidebar width, and capture paired screenshots. This is limited shell verification, not pixel-perfect parity of all screens or interactions.

## Significant engineering decisions
- Exact versions are pinned in `package-lock.json`. No extra hosted infrastructure is introduced.
- Use incremental migrations: the first ten application tables support current core work; protected Calendar/Push tables are deferred to their milestones. No production reset or import is performed.
- An administrator privately configures one Google email. A database trigger accepts only its verified Google identity and binds the auth UUID. Browser/server/RLS access relies on that bound UUID; real emails and credentials are not committed.
- Mutations use explicit owner-checked database functions with restricted execution permissions. Completion/restore retain ranks; movement uses owner-scoped transaction locks, same-priority gap allocation and atomic rebalance when necessary. Task edits require the current `updated_at` version.
- Resource URLs use WHATWG parsing at the HTTP boundary and database scheme/host/default-port normalization; preserve path/query/fragment semantics, reject credentials and non-HTTP(S), and make no remote metadata requests.
- Realtime uses private, payload-free invalidations and an owner policy, followed by protected API reloads. App tables are not added to the Postgres Changes publication. This avoids its documented DELETE/RLS limitation. See [Supabase Postgres Changes](https://supabase.com/docs/guides/realtime/postgres-changes) and [private database broadcasts](https://supabase.com/docs/guides/realtime/subscribing-to-database-changes). Hosted delivery remains unverified.
- Only theme preference is persisted in browser localStorage. Application records are not stored there. The app fails closed when Supabase is not configured.
- Product Owner decisions from 2026-12-01 are recorded in document 03: default project section/retain final section, Today/Home Calendar only/no AI preview, and reminder timezone/DST/travel rules.

## Known issues and limitations
- The task editor still uses interim native date/select controls, and Settings is an initial implementation. These are **not approved as final replacements** for V11 custom controls/layout. Complete fidelity work before acceptance.
- Broader project/label/resource interaction coverage, touch dragging, section animation/autoscroll, completed-history grouping, and resource placement ordering remain incomplete. Do not interpret passing smoke tests as all T01–T30 criteria passing.
- True concurrent multi-session database races are not covered by the serial embedded database suite; validate them against Supabase.
- Hosted auth/RLS/realtime and external integrations are NOT TESTED. Real iPhone/PWA behavior and owner UAT are NOT TESTED.
- Docker is installed but its daemon was not running. Embedded PostgreSQL was used instead; it is not a substitute for Supabase integration verification.
- No independent Claude Code QA report has been created or fabricated. Independent QA remains optional.

## Product Owner actions and next continuation
1. Complete [local setup](local-setup.md): isolated Supabase project, Google OAuth, owner registry, migrations, and `.env.local`. Keep credentials out of chat and Git.
2. After configuration is ready, execute real owner/non-owner login and persistence/realtime tests before treating the foundation as complete.
3. Continue the listed core UI/fidelity work and unverified acceptance cases; then implement external integrations in milestone order. Calendar consent and AI spending/credentials require later setup; do not silently enable costs or deploy production.

## Git references
- `78ccf7e`: inspected documentation-only starting point.
- `ae61577`: autonomous workflow, Product Owner clarifications, initial progress and setup instructions.
- `a1f02aec9fe1e7ed5f125a81cce88919c246e57f`: protected foundation and initial task/project/label/resource/reminder workflows, six migrations, local tests, and paired V11 shell evidence. This is an in-progress checkpoint, not completed milestone acceptance.
