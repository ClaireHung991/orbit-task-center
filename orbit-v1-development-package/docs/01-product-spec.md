# Product specification

## Product and scope
Orbit V1 is for one owner, on desktop and iPhone, via responsive web and installable PWA. It is online only. Keep the V11 interaction patterns and visual identity. 24-hour time throughout. The app is not a team product or a replacement for Google Calendar.

## Screens and flows
| Screen | Required behavior |
|---|---|
| Home | Separate due-today and overdue counts; focus lists, upcoming calendar events, quick-access resources. No active-project or speculative upcoming-task metric. |
| Inbox | Active unassigned tasks; capture now, organize later. |
| Today | Overdue, Today, Today's Schedule (desktop 30/40/30 intent); independent date-only reminders shown; reschedule overdue by dragging to Today; calendar visibility filter and timed event lanes. |
| Upcoming | Horizontal daily columns, 14-day window, earlier/later by 7 days, drag across days changes target date, same-day reorder. |
| Project board | Sections, draggable headers and cards, add task in section, shared resource chips, show completed toggle, project settings/menu. |
| All projects | Search, active/archive view, completed/open counts and progress; create, restore, delete with confirmation. |
| Completed | Group by local completion date; newest first, project filter, week/month counts, restore. |
| Manage Labels / detail | Create, rename, delete, search, Open/Completed/All filter; automatic priority + created time sort. |
| Resources | Active/archive list, manual editor, home favorites, shared placement management, archive/restore/delete. |
| Task editor | Title, description, searchable project/section and labels, P1–P4, optional target date/time, optional independent reminder date/time. 24-hour typed/preset time inputs; review and save. |
| Settings | General, appearance, Google Calendar integration, notification/device management, data backup. |
| AI Capture | Voice/text input → interpretation → editable task draft → explicit save. |

Standalone Calendar screen: V11 contains month/week/timeline rendering functions but does not expose a dedicated Calendar navigation entry and the render router does not route to it. Preserve reachable Today/Home schedule flows. Whether to expose a standalone calendar page is an open product item, not implied by the cache window. AI context preview in V11 is a local JSON demo; production backup belongs in Settings, and external AI access is deferred. Confirm whether to retain the separate preview page before removing or exposing it.

## Approved additions/changes versus prototype
Real sign-in, cloud persistence, realtime cross-device refresh, read-only calendar sync, reminders with Web Push, AI capture, hard delete for tasks/projects/sections, backup import/export, priority-first drag order, shared Today/Upcoming day order, removal of Resource Type and Category fields, URL duplicate prevention. Keep underlying UI interactions unless these approved changes require a targeted control. No demo reset in production. Resource metadata remains manual.

## Exclusions
Offline read/write, native iOS, external AI/MCP tools, share-sheet/Shortcuts, browser extension, automatic website metadata, calendar editing or task writeback, multi-user workspaces, activity log, recurring task functionality, RAG/vector DB. No new product features without owner approval.
