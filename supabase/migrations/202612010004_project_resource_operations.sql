begin;
create function public.change_project(project_id uuid,project_name text default null,archived boolean default null,remove boolean default false) returns void language plpgsql security definer set search_path='' as $$
declare owner_id uuid:=private.require_owner();
begin
 perform pg_advisory_xact_lock(hashtext(owner_id::text));
 if not exists(select 1 from public.projects p where p.id=project_id and p.user_id=owner_id) then raise exception 'Project not found' using errcode='P0002'; end if;
 if remove then delete from public.projects where id=project_id; return; end if;
 update public.projects set name=coalesce(trim(project_name),name), status=case when archived is null then status when archived then 'archived' else 'active' end, archived_at=case when archived is null then archived_at when archived then coalesce(archived_at,now()) else null end where id=project_id;
 if archived is not null then
  update public.reminders r set status=case when archived then 'paused' when scheduled_at>now() then 'pending' else 'expired' end
  where r.reminder_time is not null and r.sent_at is null and r.task_id in (select id from public.tasks t where t.project_id=change_project.project_id and t.status='todo');
 end if;
end; $$;
create function public.save_section(project_id uuid,section_name text,section_id uuid default null) returns uuid language plpgsql security definer set search_path='' as $$
declare owner_id uuid:=private.require_owner(); result uuid;
begin
 perform pg_advisory_xact_lock(hashtext(owner_id::text));
 if not exists(select 1 from public.projects p where p.id=project_id and p.user_id=owner_id and p.status='active') then raise exception 'Invalid project' using errcode='23514'; end if;
 if section_id is null then
  insert into public.sections(project_id,name,position) select save_section.project_id,trim(section_name),coalesce(max(position),0)+1024 from public.sections s where s.project_id=save_section.project_id returning id into result;
 else
  update public.sections s set name=trim(section_name) where s.id=section_id and s.project_id=save_section.project_id returning id into result;
  if not found then raise exception 'Section not found' using errcode='P0002'; end if;
 end if;return result;
end; $$;
create function public.delete_section(section_id uuid) returns void language plpgsql security definer set search_path='' as $$
declare owner_id uuid:=private.require_owner(); pid uuid;
begin
 perform pg_advisory_xact_lock(hashtext(owner_id::text));
 select s.project_id into pid from public.sections s join public.projects p on p.id=s.project_id where s.id=section_id and p.user_id=owner_id;
 if pid is null then raise exception 'Section not found' using errcode='P0002'; end if;
 if (select count(*) from public.sections where project_id=pid)<=1 then raise exception 'Keep at least one section' using errcode='23514'; end if;
 delete from public.sections where id=section_id;
end; $$;
create function public.reorder_sections(project_id uuid,section_ids uuid[]) returns void language plpgsql security definer set search_path='' as $$
declare owner_id uuid:=private.require_owner();
begin
 perform pg_advisory_xact_lock(hashtext(owner_id::text));
 if not exists(select 1 from public.projects p where p.id=project_id and p.user_id=owner_id and p.status='active') then raise exception 'Invalid project' using errcode='23514'; end if;
 if (select array_agg(id order by id) from public.sections s where s.project_id=reorder_sections.project_id) is distinct from (select array_agg(id order by id) from unnest(section_ids) as id) then raise exception 'Sections changed; reload' using errcode='40001'; end if;
 update public.sections s set position=ordered.ordinality*1024 from unnest(section_ids) with ordinality as ordered(id,ordinality) where s.id=ordered.id;
end; $$;
create function public.save_resource(resource_name text,resource_url text,resource_icon text default '🔗',resource_id uuid default null,place_at text default null) returns uuid language plpgsql security definer set search_path='' as $$
declare owner_id uuid:=private.require_owner(); result uuid; normalized text:=trim(resource_url); scheme text; authority text; tail text;
begin
 if normalized !~* '^https?://[^/?#[:space:]@]+([/?#][^[:space:]]*)?$' or length(normalized)>4096 then raise exception 'Invalid HTTP(S) URL' using errcode='23514'; end if;
 scheme:=lower(split_part(normalized,'://',1));authority:=lower(substring(normalized from '^[^:]+://([^/?#]+)'));tail:=substring(normalized from '^[^:]+://[^/?#]+(.*)$');
 if scheme='https' then authority:=regexp_replace(authority,':443$','');else authority:=regexp_replace(authority,':80$','');end if;
 if tail='' or left(tail,1) in ('?','#') then tail:='/'||tail;end if;
 normalized:=scheme||'://'||authority||tail;
 if resource_id is null then insert into public.resources(user_id,name,url,icon) values(owner_id,trim(resource_name),normalized,left(resource_icon,32)) returning id into result;
 else update public.resources set name=trim(resource_name),url=normalized,icon=left(resource_icon,32) where id=resource_id and user_id=owner_id returning id into result;
 if not found then raise exception 'Resource not found' using errcode='P0002';end if;
 end if;
 if place_at is not null then perform public.place_resource(result,case when place_at='home' then null else place_at::uuid end,false);end if;
 return result;
end; $$;
create function public.change_resource(resource_id uuid,archived boolean default null,remove boolean default false) returns void language plpgsql security definer set search_path='' as $$
declare owner_id uuid:=private.require_owner();
begin
 if remove then delete from public.resources where id=resource_id and user_id=owner_id;
 else update public.resources set status=case when archived then 'archived' else 'active' end,archived_at=case when archived then now() else null end where id=resource_id and user_id=owner_id;
 end if;
end; $$;
create function public.place_resource(resource_id uuid,project_id uuid default null,remove boolean default false) returns void language plpgsql security definer set search_path='' as $$
declare owner_id uuid:=private.require_owner();
begin
 perform pg_advisory_xact_lock(hashtext(owner_id::text));
 if not exists(select 1 from public.resources r where r.id=resource_id and r.user_id=owner_id) or (project_id is not null and not exists(select 1 from public.projects p where p.id=project_id and p.user_id=owner_id)) then raise exception 'Invalid placement' using errcode='23514';end if;
 if remove then delete from public.resource_placements p where p.resource_id=place_resource.resource_id and p.project_id is not distinct from place_resource.project_id;
 else insert into public.resource_placements(resource_id,location_type,project_id,position)
 select place_resource.resource_id,case when place_resource.project_id is null then 'home' else 'project' end,place_resource.project_id,coalesce(max(p.position),0)+1024 from public.resource_placements p where p.project_id is not distinct from place_resource.project_id on conflict do nothing;
 end if;
end; $$;
revoke all on function public.change_project(uuid,text,boolean,boolean),public.save_section(uuid,text,uuid),public.delete_section(uuid),public.reorder_sections(uuid,uuid[]),public.save_resource(text,text,text,uuid,text),public.change_resource(uuid,boolean,boolean),public.place_resource(uuid,uuid,boolean) from public,anon;
grant execute on function public.change_project(uuid,text,boolean,boolean),public.save_section(uuid,text,uuid),public.delete_section(uuid),public.reorder_sections(uuid,uuid[]),public.save_resource(text,text,text,uuid,text),public.change_resource(uuid,boolean,boolean),public.place_resource(uuid,uuid,boolean) to authenticated;
commit;
