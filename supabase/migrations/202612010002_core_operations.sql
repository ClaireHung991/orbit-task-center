begin;
create function public.create_project(project_name text) returns uuid language plpgsql security definer set search_path='' as $$
declare owner_id uuid := private.require_owner(); result uuid;
begin
 perform pg_advisory_xact_lock(hashtext(owner_id::text));
 insert into public.projects(user_id,name,position) select owner_id,trim(project_name),coalesce(max(position),0)+1024 from public.projects where user_id=owner_id returning id into result;
 insert into public.sections(project_id,name,position) values(result,'To do',1024);
 return result;
end; $$;
create function public.save_task(payload jsonb) returns uuid language plpgsql security definer set search_path='' as $$
declare owner_id uuid := private.require_owner(); result uuid; previous public.tasks; pid uuid := nullif(payload->>'project_id','')::uuid; sid uuid := nullif(payload->>'section_id','')::uuid; label uuid; expected timestamptz := nullif(payload->>'updated_at','')::timestamptz; context text; key text;
begin
 perform pg_advisory_xact_lock(hashtext(owner_id::text));
 result:=coalesce(nullif(payload->>'id','')::uuid,gen_random_uuid());
 if payload->>'id' is not null then
   select * into previous from public.tasks where id=result and user_id=owner_id for update;
   if not found then raise exception 'Task not found' using errcode='P0002'; end if;
   if expected is null or previous.updated_at<>expected then raise exception 'Task changed; reload before saving' using errcode='40001'; end if;
 end if;
 if pid is not null then
   if not exists(select 1 from public.projects where id=pid and user_id=owner_id and status='active') then raise exception 'Invalid project' using errcode='23514'; end if;
   if sid is null then select id into sid from public.sections where project_id=pid order by position,id limit 1; end if;
   if sid is null or not exists(select 1 from public.sections where id=sid and project_id=pid) then raise exception 'Invalid section' using errcode='23514'; end if;
 elsif sid is not null then raise exception 'Section requires project' using errcode='23514'; end if;
 insert into public.tasks(id,user_id,title,description,project_id,section_id,priority,due_date,due_time)
 values(result,owner_id,trim(payload->>'title'),coalesce(payload->>'description',''),pid,sid,coalesce((payload->>'priority')::smallint,4),nullif(payload->>'due_date','')::date,nullif(payload->>'due_time','')::time)
 on conflict(id) do update set title=excluded.title,description=excluded.description,project_id=excluded.project_id,section_id=excluded.section_id,priority=excluded.priority,due_date=excluded.due_date,due_time=excluded.due_time;
 if payload ? 'label_ids' then
   delete from public.task_labels where task_id=result;
   for label in select jsonb_array_elements_text(payload->'label_ids')::uuid loop
     if not exists(select 1 from public.labels where id=label and user_id=owner_id) then raise exception 'Invalid label' using errcode='23514'; end if;
     insert into public.task_labels values(result,label) on conflict do nothing;
   end loop;
 end if;
 -- Remove only memberships made obsolete by a date/section/priority edit. Completion never changes ranks.
 delete from public.task_positions where task_id=result and
   ((context_type='daily' and context_key is distinct from payload->>'due_date') or
    (context_type='project_section' and context_key is distinct from sid::text) or
    (context_type='inbox' and pid is not null) or
    (context_type='overdue' and previous.due_date is distinct from nullif(payload->>'due_date','')::date) or
    (previous.priority is not null and previous.priority<>coalesce((payload->>'priority')::smallint,4)));
 for context,key in select * from (values
   ('inbox'::text,case when pid is null then 'inbox' end),
   ('project_section',sid::text),('daily',nullif(payload->>'due_date',''))
 ) as memberships(context_type,context_key) where context_key is not null loop
   insert into public.task_positions(task_id,context_type,context_key,position)
   select result,context,key,coalesce(max(position),0)+1024 from public.task_positions where context_type=context and context_key=key
   on conflict(task_id,context_type,context_key) do nothing;
 end loop;
 return result;
end; $$;
create function public.set_task_completed(task_id uuid,completed boolean,expected_updated_at timestamptz) returns void language plpgsql security definer set search_path='' as $$
declare owner_id uuid:=private.require_owner();
begin
 update public.tasks set status=case when completed then 'completed' else 'todo' end,completed_at=case when completed then coalesce(completed_at,now()) else null end
 where id=task_id and user_id=owner_id and updated_at=expected_updated_at;
 if not found then raise exception 'Task changed or not found; reload' using errcode='40001'; end if;
 update public.reminders set status=case when completed or exists(select 1 from public.tasks t join public.projects p on p.id=t.project_id where t.id=set_task_completed.task_id and p.status='archived') then 'paused' when scheduled_at>now() then 'pending' else 'expired' end where reminders.task_id=set_task_completed.task_id and reminder_time is not null and sent_at is null;
end; $$;
create function public.delete_task(task_id uuid,expected_updated_at timestamptz) returns void language plpgsql security definer set search_path='' as $$
declare owner_id uuid:=private.require_owner();
begin
 delete from public.tasks where id=task_id and user_id=owner_id and updated_at=expected_updated_at;
 if not found then raise exception 'Task changed or not found; reload' using errcode='40001'; end if;
end; $$;
create function public.save_label(label_name text,label_id uuid default null) returns uuid language plpgsql security definer set search_path='' as $$
declare owner_id uuid:=private.require_owner(); result uuid;
begin
 if label_id is null then insert into public.labels(user_id,name) values(owner_id,trim(label_name)) returning id into result;
 else update public.labels set name=trim(label_name) where id=label_id and user_id=owner_id returning id into result;
 if not found then raise exception 'Label not found' using errcode='P0002'; end if;
 end if; return result;
end; $$;
create function public.delete_label(label_id uuid) returns void language plpgsql security definer set search_path='' as $$
declare owner_id uuid:=private.require_owner();
begin delete from public.labels where id=label_id and user_id=owner_id; end; $$;
create function public.update_profile(profile_name text,profile_timezone text) returns void language plpgsql security definer set search_path='' as $$
declare owner_id uuid:=private.require_owner();
begin
 if not exists(select 1 from pg_timezone_names where name=profile_timezone) then raise exception 'Invalid timezone' using errcode='23514'; end if;
 update public.profiles set display_name=trim(profile_name),timezone=profile_timezone where id=owner_id;
end; $$;

revoke all on function public.create_project(text),public.save_task(jsonb),public.set_task_completed(uuid,boolean,timestamptz),public.delete_task(uuid,timestamptz),public.save_label(text,uuid),public.delete_label(uuid),public.update_profile(text,text) from public,anon;
grant execute on function public.create_project(text),public.save_task(jsonb),public.set_task_completed(uuid,boolean,timestamptz),public.delete_task(uuid,timestamptz),public.save_label(text,uuid),public.delete_label(uuid),public.update_profile(text,text) to authenticated;
commit;
