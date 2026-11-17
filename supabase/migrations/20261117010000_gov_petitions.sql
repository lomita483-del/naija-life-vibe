-- Government House: citizen petitions to departments + access summary for the building's permission-based rooms.
create table if not exists public.gov_petitions(
  id uuid primary key default gen_random_uuid(),
  player_id uuid not null references public.players(id) on delete cascade,
  dept text not null, title text not null, body text not null,
  status text not null default 'open' check (status in ('open','reviewing','resolved','rejected')),
  reply text, handled_by uuid, created_at timestamptz not null default now(), updated_at timestamptz not null default now());
create index if not exists gov_petitions_dept on public.gov_petitions(dept, created_at desc);
create index if not exists gov_petitions_player on public.gov_petitions(player_id);
alter table public.gov_petitions enable row level security;
revoke all on public.gov_petitions from anon, authenticated;

create or replace function public._dept_office(_dept text) returns text language sql immutable set search_path='' as $$
  select case _dept when 'finance' then 'minister_finance' when 'health' then 'minister_health' when 'education' then 'minister_education'
    when 'internal' then 'minister_police' else 'mayor' end $$;

create or replace function public._can_handle_dept(_pid uuid,_dept text) returns boolean language sql security definer stable set search_path='' as $$
  select public._is_admin_pid(_pid) or public._office(_pid,'president') or public._office(_pid,'vice_president') or public._office(_pid,public._dept_office(_dept)) $$;

create or replace function public.gov_my_access() returns json language plpgsql security definer stable set search_path='' as $$
declare me uuid:=public._rp_me();
begin
  return json_build_object(
    'offices',coalesce((select json_agg(h.office) from public.gov_holders h where h.player_id=me and (h.until is null or h.until>now())),'[]'::json),
    'role',(select r.role from public.rp_roles r where r.player_id=me),
    'is_admin',public._is_admin_pid(me));
end $$;

create or replace function public.gov_petition_submit(_dept text,_title text,_body text) returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me(); r public.gov_petitions;
begin
  if me is null then raise exception 'Sign in first.'; end if;
  if _dept not in ('public_service','finance','internal','works','education','health','complaints','records') then raise exception 'Unknown department.'; end if;
  if length(trim(coalesce(_title,'')))<3 or length(trim(coalesce(_body,'')))<5 then raise exception 'Write a title and a short message.'; end if;
  perform public._rp_cd(me,'petition',45);
  insert into public.gov_petitions(player_id,dept,title,body) values(me,_dept,left(trim(_title),80),left(trim(_body),500)) returning * into r;
  return json_build_object('id',r.id);
end $$;

create or replace function public.gov_petitions_list(_dept text default null) returns json language plpgsql security definer stable set search_path='' as $$
declare me uuid:=public._rp_me();
begin
  return coalesce((select json_agg(x order by x.created_at desc) from (
    select p.id,p.dept,p.title,p.body,p.status,p.reply,p.created_at,public._rp_pname(p.player_id) as who,(p.player_id=me) as mine
    from public.gov_petitions p
    where (p.player_id=me or (_dept is not null and p.dept=_dept and public._can_handle_dept(me,p.dept)))
    order by p.created_at desc limit 25) x),'[]'::json);
end $$;

create or replace function public.gov_petition_resolve(_id uuid,_status text,_reply text) returns void language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me(); p public.gov_petitions;
begin
  select * into p from public.gov_petitions where id=_id;
  if not found then raise exception 'Petition not found.'; end if;
  if not public._can_handle_dept(me,p.dept) then raise exception 'You are not authorised to handle this department.'; end if;
  if _status not in ('reviewing','resolved','rejected') then raise exception 'Bad status.'; end if;
  update public.gov_petitions set status=_status,reply=left(coalesce(_reply,''),300),handled_by=me,updated_at=now() where id=_id;
end $$;

do $$ declare f text; begin
  foreach f in array array['gov_my_access()','gov_petition_submit(text,text,text)','gov_petitions_list(text)','gov_petition_resolve(uuid,text,text)'] loop
    execute format('revoke all on function public.%s from public, anon',f);
    execute format('grant execute on function public.%s to authenticated',f);
  end loop;
end $$;
