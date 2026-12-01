# Testing and acceptance criteria

Run unit tests for domain logic, integration tests against isolated PostgreSQL/Supabase, Playwright E2E for actual UI; lint/typecheck/build at milestone gates. Use seeded fixtures, fixed clock and timezone, deterministic fonts and viewport. No test writes to live data. Test Chromium and WebKit, real iPhone for PWA push/touch where available. Report unrun tests and environment limitations. These are required acceptance cases, not results.

| ID | Scenario | Expected |
|---|---|---|
| T01 | Create/complete/restore/recomplete | Same UUID; completion timestamp set/cleared/new; other fields and positions retained; counts update |
| T02 | Delete task after confirmation/cancel | Cancel no change; confirm cascades dependencies only |
| T03 | P1/P2 mixed drag | Priority ascending; same priority exact insertion; cross-priority constrained; no priority mutation or arrow UI |
| T04 | New task/change priority | Appends within priority group in relevant contexts |
| T05 | Cross-date drop | Due date changes, due time/reminder/project unchanged; Today and Upcoming same-date order matches; Home mirrors |
| T06 | Cross-section drop | Project/section valid; due and reminder unchanged; daily ordering unchanged |
| T07 | Complete and restore in ordered list | Position retained even with intervening inserts |
| T08 | Reorder concurrent/gap exhausted | Atomic rebalance, deterministic ranks, rollback on error, no lost/duplicate tasks |
| T09 | Date boundary | Yesterday overdue, earlier time today still Today, undated excluded, date-only reminder shown once |
| T10 | Taipei → Chicago January | Floating task date/time unchanged; pending schedule 09:00 local becomes 15:00 UTC instead of 01:00 UTC; fixed calendar instant shifts displayed local date/time |
| T11 | DST and timezone foreground/resume | Zone detected, local dates calculated correctly, documented gap/fold policy, sent reminders not repeated |
| T12 | Project creation/archive/restore | To do section atomic; archive hides active date views, preserves completed history and resource placements; restores ranks and eligible future reminders |
| T13 | Delete section/project | Count includes completed tasks, confirmation required, cascades correct, shared resources/labels survive |
| T14 | Label rename/delete/filter | Case-insensitive duplicate rejected; rename everywhere; delete only junctions; Open/Completed/All sorted priority and created DESC |
| T15 | Resource duplicate/placement | Same normalized URL rejected with reuse path; one record many placements; no duplicate home or project placement |
| T16 | Resource lifecycle | Edit everywhere, reorder location only, archive/restore placements, delete resource cascades only placements |
| T17 | Calendar consent/sync | Separate consent; one account many calendars; open/5min/manual; no write scope or writes |
| T18 | Calendar recurrence/cache | All-day exclusive end, multi-day/overlapping events, recurring exceptions/cancel/deletion, bounded cache, pagination, out-of-window fetch |
| T19 | Calendar failures | Last good cache retained, 410 recovery if incremental, refresh/reconnect, disconnect clears cache/tokens only |
| T20 | Reminder date-only | No delivery scheduled, visible in Today on date |
| T21 | Reminder timed | One per task; all active devices, title/project payload, click task; complete/archive/delete suppress pending |
| T22 | Reminder retry | Failed device alone retried at most 3 times within 15 min; no retry successful device, invalid subscription disabled; generation protects edit/reschedule |
| T23 | Restore and time change | Restore future unsent only; past no backfill; due-date change does not reschedule; timezone update unsent only |
| T24 | Auth/RLS | Owner only, non-owner and anonymous denied via UI/API/DB/RPC/realtime; no leaked service key, token, push secret |
| T25 | Cross-device/network | Active clients update; refetch after reconnect; failed writes visible/rollback; no offline queue or false success |
| T26 | AI capture | Voice/text parse, date/priority validation, unmatched Inbox, no auto creation, review before save; error retains input; permission denied manual fallback |
| T27 | Backup | Export authoritative data without secrets; invalid import rejected before write; confirmed restore atomic, relationships intact, no replay; cancellation no write |
| T28 | PWA/device settings | Install icon and manifest, explicit permission, test push, revocation, local theme vs cloud preferences |
| T29 | UI fidelity | Compare same fixtures and viewport to V11; effective color, font, spacing, icons, layouts; approved diffs only |
| T30 | Interaction fidelity | Whole card opens, checkbox isolated, drag no accidental modal, section overlay smooth/autoscroll, touch drag, keyboard Q/Escape, modal/picker placement and scroll, toast and completed state |

## Visual reference protocol
Use original V11 HTML, reset only isolated fixture storage, freeze date and seed equivalent data; screenshot desktop light/dark and mobile widths (e.g. 1440, 1024, 768, 390 CSS px). Compare Home, Today, Upcoming, Project, All projects, Inbox, Completed, Labels, Resources, task editor, popovers, Settings and capture. Compare semantic tokens and computed styles as well as screenshots. New approved controls have no exact original baseline; use matching existing patterns and owner review. Historical CSS overrides mean effective style, not first matching declaration, is authoritative. External fonts should be available or controlled consistently. Do not treat screenshot thresholds as permission to redesign. Include pointer and touch drag tests, scroll position, drop previews, cancel and cross-column movement. No claim of pixel-perfect parity until baseline and production tested.

## Live verification and caveats
Google/OAuth and actual Web Push require real configured credentials and supported browsers; mocks are not sufficient to claim live success. Provider push acceptance is not a guarantee of receipt or exact delivery time. Free-tier suspension, network failure and timezone changes with app closed must be documented. Owner reviews any open product items before milestone depending on them. Confirm no new feature or UX deviations before launch.

## Self-testing and optional independent QA reporting
Codex executes applicable tests and self-review and records evidence in [development-progress.md](development-progress.md). When requested by the Product Owner, Claude Code independently verifies applicable criteria against actual implementation and test evidence under [07 — Development and independent QA workflow](07-development-workflow.md), without modifying implementation code during QA. Record source criteria, methods, evidence, limitations, findings, and retests in `docs/qa-reports/milestone-NN-qa.md` using the [QA report template](qa-reports/QA-REPORT-TEMPLATE.md). Unverified requirements must remain explicitly PARTIAL or NOT TESTED, never PASS. Independent QA is not a milestone gate. Its verdict does not replace final Product Owner product acceptance.
