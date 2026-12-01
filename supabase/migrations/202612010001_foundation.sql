begin;
create schema if not exists private;
revoke all on schema private from public, anon, authenticated;
create table private.owner_account (
  singleton boolean primary key default true check(singleton),
  email text not null check(email = lower(trim(email)) and position('@' in email)>1),
  user_id uuid unique references auth.users(id)
);
revoke all on private.owner_account from public, anon, authenticated;

create function private.is_owner() returns boolean language sql stable security definer set search_path = '' as $$
  select exists(select 1 from private.owner_account where user_id = auth.uid());
$$;
revoke all on function private.is_owner() from public;
grant usage on schema private to authenticated;
grant execute on function private.is_owner() to authenticated;

create table public.profiles (
 id uuid primary key references auth.users(id) on delete cascade,
 display_name text not null default 'Owner' check(length(trim(display_name)) between 1 and 80),
 timezone text not null default 'UTC',
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create function private.provision_owner() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.raw_app_meta_data->>'provider' is distinct from 'google'
     or coalesce(new.raw_user_meta_data->>'email_verified','false') <> 'true' then
    raise exception 'Only the approved Google identity can sign in' using errcode='42501';
  end if;
  update private.owner_account set user_id=new.id
    where email=lower(new.email) and (user_id is null or user_id=new.id);
  if not found then raise exception 'Account is not allowed' using errcode='42501'; end if;
  insert into public.profiles(id,display_name) values(new.id,coalesce(nullif(left(trim(new.raw_user_meta_data->>'name'),80),''),'Owner'));
  return new;
end;
$$;
revoke all on function private.provision_owner() from public;
create trigger orbit_provision_owner after insert on auth.users for each row execute function private.provision_owner();

create table public.projects (
 id uuid primary key default gen_random_uuid(), user_id uuid not null references public.profiles(id),
 name text not null check(length(trim(name)) between 1 and 160),
 status text not null default 'active' check(status in ('active','archived')),
 position bigint not null, archived_at timestamptz,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
 unique(id,user_id), check((status='archived')=(archived_at is not null))
);
create table public.sections (
 id uuid primary key default gen_random_uuid(), project_id uuid not null references public.projects(id) on delete cascade,
 name text not null check(length(trim(name)) between 1 and 160), position bigint not null,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now(), unique(id,project_id)
);
create table public.tasks (
 id uuid primary key default gen_random_uuid(), user_id uuid not null references public.profiles(id),
 title text not null check(length(trim(title)) between 1 and 1000), description text not null default '' check(length(description)<=20000),
 project_id uuid, section_id uuid, priority smallint not null default 4 check(priority between 1 and 4),
 status text not null default 'todo' check(status in ('todo','completed')),
 due_date date, due_time time, completed_at timestamptz,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
 foreign key(project_id,user_id) references public.projects(id,user_id) on delete cascade,
 foreign key(section_id,project_id) references public.sections(id,project_id) on delete cascade,
 check((project_id is null)=(section_id is null)), check(due_time is null or due_date is not null),
 check((status='completed')=(completed_at is not null)), unique(id,user_id)
);
create table public.labels (
 id uuid primary key default gen_random_uuid(), user_id uuid not null references public.profiles(id),
 name text not null check(length(trim(name)) between 1 and 80),
 created_at timestamptz not null default now(), updated_at timestamptz not null default now(), unique(id,user_id)
);
create unique index labels_name_unique on public.labels(user_id,lower(trim(name)));
create table public.task_labels (
 task_id uuid not null references public.tasks(id) on delete cascade,
 label_id uuid not null references public.labels(id) on delete cascade,
 primary key(task_id,label_id)
);
create table public.task_positions (
 id uuid primary key default gen_random_uuid(), task_id uuid not null references public.tasks(id) on delete cascade,
 context_type text not null check(context_type in ('project_section','daily','inbox','overdue')),
 context_key text not null, position bigint not null,
 unique(task_id,context_type,context_key),
 check((context_type='inbox' and context_key='inbox') or (context_type='overdue' and context_key='overdue') or (context_type='daily' and context_key ~ '^\d{4}-\d{2}-\d{2}$') or (context_type='project_section' and context_key ~ '^[0-9a-f-]{36}$'))
);
create table public.reminders (
 id uuid primary key default gen_random_uuid(), task_id uuid not null unique references public.tasks(id) on delete cascade,
 reminder_date date not null, reminder_time time, scheduled_at timestamptz, sent_at timestamptz,
 status text not null check(status in ('date_only','pending','sent','paused','expired','failed')),
 generation bigint not null default 1 check(generation>0),
 created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
 check((reminder_time is null)=(status='date_only')),
 check(reminder_time is not null or scheduled_at is null)
);
create table public.resources (
 id uuid primary key default gen_random_uuid(), user_id uuid not null references public.profiles(id),
 name text not null check(length(trim(name)) between 1 and 200), url text not null check(url ~ '^https?://'), icon text not null default '🔗',
 status text not null default 'active' check(status in ('active','archived')), archived_at timestamptz,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
 unique(user_id,url), check((status='archived')=(archived_at is not null))
);
create table public.resource_placements (
 id uuid primary key default gen_random_uuid(), resource_id uuid not null references public.resources(id) on delete cascade,
 location_type text not null check(location_type in ('home','project')), project_id uuid references public.projects(id) on delete cascade,
 position bigint not null, created_at timestamptz not null default now(), check((location_type='home')=(project_id is null))
);
create unique index resource_home_unique on public.resource_placements(resource_id) where location_type='home';
create unique index resource_project_unique on public.resource_placements(resource_id,project_id) where location_type='project';

create function private.touch_updated_at() returns trigger language plpgsql set search_path='' as $$ begin new.updated_at=clock_timestamp(); return new; end; $$;
revoke all on function private.touch_updated_at() from public;
do $$ declare t text; begin
 foreach t in array array['profiles','projects','sections','tasks','labels','reminders','resources'] loop
 execute format('create trigger touch_updated_at before update on public.%I for each row execute function private.touch_updated_at()',t);
 end loop;
end $$;

alter table public.profiles enable row level security;
create policy owner_read on public.profiles for select to authenticated using(id=auth.uid() and private.is_owner());
do $$ declare t text; begin
 foreach t in array array['projects','tasks','labels','resources'] loop
 execute format('alter table public.%I enable row level security',t);
 execute format('create policy owner_read on public.%I for select to authenticated using(user_id=auth.uid() and private.is_owner())',t);
 end loop;
end $$;
alter table public.sections enable row level security;
create policy owner_read on public.sections for select to authenticated using(private.is_owner() and exists(select 1 from public.projects p where p.id=project_id and p.user_id=auth.uid()));
alter table public.task_labels enable row level security;
create policy owner_read on public.task_labels for select to authenticated using(private.is_owner() and exists(select 1 from public.tasks t where t.id=task_id and t.user_id=auth.uid()) and exists(select 1 from public.labels l where l.id=label_id and l.user_id=auth.uid()));
alter table public.task_positions enable row level security;
create policy owner_read on public.task_positions for select to authenticated using(private.is_owner() and exists(select 1 from public.tasks t where t.id=task_id and t.user_id=auth.uid()));
alter table public.reminders enable row level security;
create policy owner_read on public.reminders for select to authenticated using(private.is_owner() and exists(select 1 from public.tasks t where t.id=task_id and t.user_id=auth.uid()));
alter table public.resource_placements enable row level security;
create policy owner_read on public.resource_placements for select to authenticated using(private.is_owner() and exists(select 1 from public.resources r where r.id=resource_id and r.user_id=auth.uid()) and (project_id is null or exists(select 1 from public.projects p where p.id=project_id and p.user_id=auth.uid())));
revoke all on public.profiles,public.projects,public.sections,public.tasks,public.labels,public.task_labels,public.task_positions,public.reminders,public.resources,public.resource_placements from anon,authenticated;
grant select on public.profiles,public.projects,public.sections,public.tasks,public.labels,public.task_labels,public.task_positions,public.reminders,public.resources,public.resource_placements to authenticated;

create index tasks_owner_due on public.tasks(user_id,status,due_date,priority);
create index tasks_section on public.tasks(project_id,section_id,status);
create index tasks_completed on public.tasks(user_id,completed_at desc) where status='completed';
create index sections_project_position on public.sections(project_id,position);
create index task_labels_reverse on public.task_labels(label_id);
create index task_positions_context on public.task_positions(context_type,context_key,position);
create index placements_project on public.resource_placements(project_id,position);
create index reminders_pending on public.reminders(scheduled_at) where status='pending';

-- All mutations go through explicit owner-checked transactional RPCs.
create function private.require_owner() returns uuid language plpgsql security definer set search_path='' as $$
begin if not private.is_owner() then raise exception 'Not authorized' using errcode='42501'; end if; return auth.uid(); end; $$;
revoke all on function private.require_owner() from public,anon,authenticated;
commit;
