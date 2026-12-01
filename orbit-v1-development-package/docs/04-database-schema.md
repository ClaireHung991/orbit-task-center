# Database schema — proposed physical contract

15 application tables (excluding auth.users and any private secret storage). UUID PK defaults via database UUID generator unless specified; system timestamps timestamptz default now, updated_at maintained on update. DATE and TIME WITHOUT TIME ZONE for floating time. Enum or CHECK constraints are acceptable. SQL migrations are agent deliverables, not included here. Nullable columns marked `?`; others required unless derived/default. User ownership enforced via RLS, parent joins and composite FKs where needed.

| Table | Fields (PostgreSQL types) |
|---|---|
| profiles | id uuid PK/FK auth.users; display_name text; timezone text; created_at, updated_at timestamptz |
| projects | id uuid PK; user_id uuid FK profiles; name text; status enum active/archived default active; position bigint; created_at, updated_at timestamptz; archived_at timestamptz? |
| sections | id uuid PK; project_id uuid FK projects; name text; position bigint; created_at, updated_at timestamptz |
| tasks | id uuid PK; user_id uuid FK profiles; title text; description text?; project_id uuid? FK projects; section_id uuid? FK sections; priority smallint default 4; status enum todo/completed default todo; due_date date?; due_time time?; created_at, updated_at timestamptz; completed_at timestamptz? |
| labels | id uuid PK; user_id uuid FK profiles; name text; created_at, updated_at timestamptz |
| task_labels | task_id uuid FK tasks; label_id uuid FK labels; composite PK (task_id,label_id) |
| task_positions | id uuid PK; task_id uuid FK tasks; context_type enum project_section/daily/inbox/overdue; context_key text; position bigint |
| resources | id uuid PK; user_id uuid FK profiles; name text; url text; icon text? default 🔗; status enum active/archived default active; created_at, updated_at timestamptz; archived_at timestamptz? |
| resource_placements | id uuid PK; resource_id uuid FK resources; location_type enum home/project; project_id uuid? FK projects; position bigint; created_at timestamptz |
| reminders | id uuid PK; task_id uuid FK tasks unique; reminder_date date; reminder_time time?; scheduled_at timestamptz?; sent_at timestamptz?; status enum date_only/pending/sent/paused/expired/failed; generation bigint default 1; created_at, updated_at timestamptz |
| push_subscriptions | id uuid PK; user_id uuid FK profiles; endpoint text unique; p256dh text; auth text; device_name text; is_active boolean default true; created_at, updated_at timestamptz |
| reminder_deliveries | id uuid PK; reminder_id uuid FK reminders; subscription_id uuid FK push_subscriptions; generation bigint; status enum pending/processing/sent/failed/expired/cancelled; attempt_count integer default 0; next_attempt_at timestamptz?; claimed_until timestamptz?; sent_at timestamptz?; last_error_code text?; created_at, updated_at timestamptz |
| calendar_connections | id uuid PK; user_id uuid FK profiles unique; google_account_id text; email text; refresh_token secret reference or encrypted text in server-only storage; status enum connected/reconnect_required/disconnected; connected_at, updated_at timestamptz |
| calendars | id uuid PK; connection_id uuid FK calendar_connections; google_calendar_id text; name text; color text?; timezone text?; is_visible boolean default true; sync_token text?; last_synced_at timestamptz? |
| calendar_events | id uuid PK; calendar_id uuid FK calendars; google_event_id text; title text; description text?; location text?; start_at, end_at timestamptz?; is_all_day boolean; start_date, end_date date?; html_link text?; source_updated_at timestamptz?; synced_at timestamptz |

Operational fields (generation, attempts, claims) are proposed implementation details necessary for safe retry; agent may refine them. Do not expose private token or push secret columns through frontend APIs. Calendar sync metadata may add window boundaries/error state if needed. For project-only tasks, section_id nullable matches prototype; resolution of visibility and final-section deletion is pending owner decision (03). Do not implement silent disappearance.

## Relationships
```mermaid
erDiagram
  profiles ||--o{ projects : owns
  profiles ||--o{ tasks : owns
  profiles ||--o{ labels : owns
  profiles ||--o{ resources : owns
  profiles ||--o{ push_subscriptions : owns
  profiles ||--o| calendar_connections : connects
  projects ||--o{ sections : contains
  projects o|--o{ tasks : organizes
  sections o|--o{ tasks : contains
  tasks ||--o{ task_labels : maps
  labels ||--o{ task_labels : maps
  tasks ||--o{ task_positions : orders
  tasks ||--o| reminders : schedules
  reminders ||--o{ reminder_deliveries : dispatches
  push_subscriptions ||--o{ reminder_deliveries : receives
  resources ||--o{ resource_placements : appears
  projects o|--o{ resource_placements : displays
  calendar_connections ||--o{ calendars : contains
  calendars ||--o{ calendar_events : caches
```

## Integrity constraints
- Nonblank trimmed titles/names. Unique case-insensitive label name per user. Priority 1..4. status/completed_at paired; project/resource archive status paired with archived_at. Due time requires date. Section requires project and must belong to it (composite FK section/project or validated transactional constraint). Parent and child owner must match; no cross-owner junctions or placements. UUID ownership cannot be changed through public mutation.
- Unique task position (task_id, context_type, context_key). Context key canonical date ISO for daily, section UUID for project_section, fixed literal inbox/overdue. Validate membership transactionally; section IDs encoded as text need explicit cleanup/checks. Rank allocation in same priority group, lock context or retry concurrent rank collision; deterministic ID fallback. Keep ranks on completion. Index context_type/context_key/position. No per-label manual position.
- Unique normalized resource URL per user (exact normalization policy pending, 03); unique resource home placement via partial index, unique resource/project for project placements via partial index; home requires null project, project requires nonnull project. Use parent ownership check. No redundant pinned/category/type field.
- Reminder unique task_id; date_only iff no time (schedule null); timed schedule UTC computed in owner zone, status may reflect eligibility; generation monotonically increases on explicit rescheduling, not mere retries. Delivery unique (reminder_id,generation,subscription_id), attempt_count bounded per generation. Enforce eligibility atomically, no re-send successful deliveries. `sent` means service accepted, not user receipt; aggregate reminder status must account for partial results. Push credentials protected and endpoint unique.
- One calendar connection per owner; unique (connection_id,google_calendar_id), unique (calendar_id,google_event_id) with stable expanded recurrence identity. All-day requires start/end DATE and null timed fields; timed requires start/end timestamps and null date fields; end strictly after start for all-day, timed allow zero duration if provider permits. Calendar cache not authoritative.

## Cascades and transactional operations
Hard delete task → task_labels, task_positions, reminders → deliveries. Delete project → its sections, all tasks and project placements; delete section → its tasks. Preserve labels and underlying resources. Avoid conflicting multiple cascade paths through composite FK design; test direct/indirect deletion. Delete label → junction only. Delete resource → placements. Disconnect → calendars/events and protected token state. Disable or delete subscription according to implementation; do not accidentally replay past reminders. Archive changes status only, retains all children and positions; notification eligibility updates transactionally. Project create + default section atomic. Backup replacement and priority changes update related rows atomically.

## Index and RLS checklist
Index owner/status/due_date/priority, project/section/status, completed_at, label reverse lookup, positions context, placements project/home, reminder due status/scheduled_at, deliveries due status/next_attempt_at, calendar events calendar/start/end and all-day dates. Add owner-scoped unique indexes where required. Every exposed table RLS enabled; owner via auth.uid or parent joins; service jobs explicit restricted paths; revoke public execute on privileged functions, set safe search_path and validate caller. Test unauthenticated and non-owner access to all tables, views, RPCs and realtime. SQL migrations and policy tests required in milestone 1; no live reset.
