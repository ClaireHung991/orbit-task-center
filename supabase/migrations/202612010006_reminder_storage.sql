begin;
-- Resolve local minute precision explicitly: earlier fold, first valid local minute after a gap.
create function private.resolve_local_time(local_day date,local_time time,zone text) returns timestamptz language plpgsql stable set search_path='' as $$
declare requested timestamp:=local_day+local_time; guess timestamptz; result timestamptz;
begin
 if not exists(select 1 from pg_timezone_names where name=zone) then raise exception 'Invalid timezone' using errcode='23514';end if;
 guess:=requested at time zone zone;
 select min(candidate) into result from generate_series(guess-interval '26 hours',guess+interval '26 hours',interval '1 minute') candidate
 where candidate at time zone zone=requested;
 if result is not null then return result;end if;
 select candidate into result from generate_series(guess-interval '26 hours',guess+interval '26 hours',interval '1 minute') candidate
 where candidate at time zone zone>requested order by candidate at time zone zone,candidate limit 1;
 return result;
end; $$;
revoke all on function private.resolve_local_time(date,time,text) from public,anon,authenticated;
alter function public.save_task(jsonb) set schema private;
revoke all on function private.save_task(jsonb) from authenticated;
create function public.save_task(payload jsonb) returns uuid language plpgsql security definer set search_path='' as $$
declare owner_id uuid:=private.require_owner(); result uuid; day date; at_time time; schedule timestamptz; zone text; task_state text; project_state text;
begin
 result:=private.save_task(payload);
 if not payload ? 'reminder_date' then return result;end if;
 day:=nullif(payload->>'reminder_date','')::date;at_time:=nullif(payload->>'reminder_time','')::time;
 if day is null then
  if at_time is not null then raise exception 'Reminder time requires date' using errcode='23514';end if;
  delete from public.reminders where task_id=result;return result;
 end if;
 select timezone into zone from public.profiles where id=owner_id;
 if at_time is not null then schedule:=private.resolve_local_time(day,at_time,zone);end if;
 select t.status,p.status into task_state,project_state from public.tasks t left join public.projects p on p.id=t.project_id where t.id=result;
 insert into public.reminders(task_id,reminder_date,reminder_time,scheduled_at,status)
 values(result,day,at_time,schedule,case when at_time is null then 'date_only' when task_state='completed' or project_state='archived' then 'paused' when schedule<=now() then 'expired' else 'pending' end)
 on conflict(task_id) do update set reminder_date=excluded.reminder_date,reminder_time=excluded.reminder_time,scheduled_at=excluded.scheduled_at,status=excluded.status,sent_at=null,generation=public.reminders.generation+1
 where public.reminders.reminder_date is distinct from excluded.reminder_date or public.reminders.reminder_time is distinct from excluded.reminder_time;
 return result;
end; $$;
revoke all on function public.save_task(jsonb) from public,anon;
grant execute on function public.save_task(jsonb) to authenticated;
-- A foreground-only API call reports observed time; reject delayed updates from older foreground events.
alter table public.profiles add column timezone_observed_at timestamptz;
create function public.report_timezone(zone text,observed_at timestamptz) returns void language plpgsql security definer set search_path='' as $$
declare owner_id uuid:=private.require_owner(); old_zone text; r record; schedule timestamptz;
begin
 perform pg_advisory_xact_lock(hashtext(owner_id::text));
 if observed_at>now()+interval '5 minutes' or observed_at<now()-interval '5 minutes' then raise exception 'Stale timezone observation' using errcode='23514';end if;
 if not exists(select 1 from pg_timezone_names where name=zone) then raise exception 'Invalid timezone' using errcode='23514';end if;
 select timezone into old_zone from public.profiles where id=owner_id and (timezone_observed_at is null or timezone_observed_at<observed_at) for update;
 if not found then return;end if;
 update public.profiles set timezone=zone,timezone_observed_at=observed_at where id=owner_id;
 if old_zone=zone then return;end if;
 for r in select reminders.* from public.reminders join public.tasks on tasks.id=reminders.task_id where tasks.user_id=owner_id and reminders.reminder_time is not null and reminders.sent_at is null and reminders.status in ('pending','paused') loop
  schedule:=private.resolve_local_time(r.reminder_date,r.reminder_time,zone);
  update public.reminders set scheduled_at=schedule,status=case when schedule<=now() then 'expired' else r.status end where id=r.id;
 end loop;
end; $$;
revoke all on function public.report_timezone(text,timestamptz) from public,anon;
grant execute on function public.report_timezone(text,timestamptz) to authenticated;
-- Profile display-name edits must not silently change reminder timezone.
create or replace function public.update_profile(profile_name text,profile_timezone text) returns void language plpgsql security definer set search_path='' as $$
declare owner_id uuid:=private.require_owner();
begin
 update public.profiles set display_name=trim(profile_name) where id=owner_id;
 perform public.report_timezone(profile_timezone,now());
end; $$;
commit;
