begin;
create function public.move_task(task_id uuid,target_type text,target_key text,before_task_id uuid default null,expected_updated_at timestamptz default null) returns void language plpgsql security definer set search_path='' as $$
declare owner_id uuid:=private.require_owner(); moving public.tasks; target_project uuid; ids uuid[]; same_priority uuid[]; before_index integer; i integer; previous_rank bigint; next_rank bigint; new_rank bigint;
begin
 perform pg_advisory_xact_lock(hashtext(owner_id::text));
 select * into moving from public.tasks t where t.id=move_task.task_id and t.user_id=owner_id and t.status='todo' for update;
 if not found or expected_updated_at is null or moving.updated_at<>expected_updated_at then raise exception 'Task changed; reload' using errcode='40001';end if;
 if moving.project_id is not null and not exists(select 1 from public.projects where id=moving.project_id and status='active') then raise exception 'Archived task' using errcode='23514';end if;
 if target_type='daily' then
  if target_key !~ '^\d{4}-\d{2}-\d{2}$' then raise exception 'Invalid date' using errcode='23514';end if;
  update public.tasks set due_date=target_key::date where id=move_task.task_id;
  delete from public.task_positions p where p.task_id=move_task.task_id and p.context_type in ('daily','overdue') and (p.context_type='overdue' or p.context_key<>target_key);
 elsif target_type='project_section' then
  select s.project_id into target_project from public.sections s join public.projects p on p.id=s.project_id where s.id=target_key::uuid and p.user_id=owner_id and p.status='active';
  if target_project is null then raise exception 'Invalid section' using errcode='23514';end if;
  update public.tasks set project_id=target_project,section_id=target_key::uuid where id=move_task.task_id;
  delete from public.task_positions p where p.task_id=move_task.task_id and p.context_type in ('inbox','project_section') and (p.context_type='inbox' or p.context_key<>target_key);
 elsif target_type='inbox' then
  if target_key<>'inbox' or moving.project_id is not null then raise exception 'Invalid Inbox context' using errcode='23514';end if;
 elsif target_type='overdue' then
  if target_key<>'overdue' or moving.due_date is null or moving.due_date >= (now() at time zone (select timezone from public.profiles where id=owner_id))::date then raise exception 'Invalid overdue context' using errcode='23514';end if;
 else raise exception 'Invalid context' using errcode='23514';end if;
 -- Materialize eligible context members; retain completed-task ranks until restore.
 insert into public.task_positions(task_id,context_type,context_key,position)
 select t.id,target_type,target_key,coalesce((select max(position) from public.task_positions where context_type=target_type and context_key=target_key),0)+row_number() over(order by t.created_at,t.id)*1024
 from public.tasks t where t.user_id=owner_id and (t.project_id is null or exists(select 1 from public.projects p where p.id=t.project_id and p.status='active')) and
 ((target_type='daily' and t.due_date::text=target_key) or (target_type='project_section' and t.section_id::text=target_key) or (target_type='inbox' and t.project_id is null) or (target_type='overdue' and t.due_date<(now() at time zone (select timezone from public.profiles where id=owner_id))::date))
 on conflict on constraint task_positions_task_id_context_type_context_key_key do nothing;
 select coalesce(array_agg(t.id order by pos.position,t.created_at,t.id),'{}') into same_priority from public.tasks t join public.task_positions pos on pos.task_id=t.id
 where pos.context_type=target_type and pos.context_key=target_key and t.priority=moving.priority and t.id<>move_task.task_id;
 before_index:=array_position(same_priority,before_task_id);
 -- A cross-priority drop is constrained to the same-priority boundary, never a priority mutation.
 if before_task_id is not null and before_index is null then
  if not exists(select 1 from public.task_positions where task_positions.task_id=before_task_id and context_type=target_type and context_key=target_key) then raise exception 'Drop target changed; reload' using errcode='40001';end if;
  if (select priority from public.tasks where id=before_task_id)<moving.priority then before_index:=1;end if;
 end if;
 if before_index is null then ids:=same_priority||task_id;
 else ids:=coalesce(same_priority[1:before_index-1],'{}')||task_id||coalesce(same_priority[before_index:array_length(same_priority,1)],'{}');end if;
 i:=array_position(ids,task_id);
 select position into previous_rank from public.task_positions where task_positions.task_id=ids[i-1] and context_type=target_type and context_key=target_key;
 select position into next_rank from public.task_positions where task_positions.task_id=ids[i+1] and context_type=target_type and context_key=target_key;
 if previous_rank is null and next_rank is null then new_rank:=1024;
 elsif previous_rank is null then new_rank:=next_rank-1024;
 elsif next_rank is null then new_rank:=previous_rank+1024;
 elsif next_rank-previous_rank>1 then new_rank:=previous_rank+(next_rank-previous_rank)/2;
 else
  for i in 1..array_length(ids,1) loop
   update public.task_positions set position=i*1024 where task_positions.task_id=ids[i] and context_type=target_type and context_key=target_key;
  end loop;
 end if;
 if new_rank is not null then update public.task_positions set position=new_rank where task_positions.task_id=move_task.task_id and context_type=target_type and context_key=target_key;end if;
 -- All movement, including reordering, advances the concurrency version.
 update public.tasks set updated_at=clock_timestamp() where id=move_task.task_id;
end; $$;
revoke all on function public.move_task(uuid,text,text,uuid,timestamptz) from public,anon;
grant execute on function public.move_task(uuid,text,text,uuid,timestamptz) to authenticated;
commit;
