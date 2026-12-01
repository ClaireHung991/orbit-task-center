begin;
-- Send private, payload-free invalidations rather than exposing DELETE row IDs through
-- Postgres Changes (whose DELETE events cannot apply row-level read authorization).
create function private.broadcast_workspace_change() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if to_regprocedure('realtime.send(jsonb,text,text,boolean)') is not null then
  perform realtime.send('{}'::jsonb,'changed','orbit:workspace',true);
 end if;
 return null;
end; $$;
revoke all on function private.broadcast_workspace_change() from public,anon,authenticated;
do $$ declare tab text; begin
 if to_regclass('realtime.messages') is not null then
  create policy orbit_owner_broadcast on realtime.messages for select to authenticated
   using (realtime.topic()='orbit:workspace' and private.is_owner());
 end if;
 foreach tab in array array['profiles','tasks','projects','sections','labels','task_labels','task_positions','reminders','resources','resource_placements'] loop
  execute format('create trigger orbit_workspace_changed after insert or update or delete on public.%I for each statement execute function private.broadcast_workspace_change()',tab);
 end loop;
end $$;
commit;
