-- Admin City Editor: admin-created roads/cars/NPCs/constructions, in-building furniture overrides, admin-only Oasis travel.
create table if not exists public.city_edits(
  id uuid primary key default gen_random_uuid(),
  city text not null default 'michael_city',
  kind text not null check (kind in ('road','car','npc','construction')),
  data jsonb not null default '{}'::jsonb,
  created_by uuid,
  created_at timestamptz not null default now());
alter table public.city_edits enable row level security;
create table if not exists public.city_furn_overrides(
  building text not null, key text not null,
  x numeric not null, z numeric not null, rot numeric not null default 0,
  updated_by uuid, updated_at timestamptz not null default now(),
  primary key(building,key));
alter table public.city_furn_overrides enable row level security;
revoke all on public.city_edits, public.city_furn_overrides from anon, authenticated;

create or replace function public._ce_admin() returns uuid language plpgsql stable security definer set search_path='' as $$
declare me uuid;
begin
  select id into me from public.players where user_id=(select auth.uid());
  if me is null or not public._is_admin_pid(me) then raise exception 'Admins only.'; end if;
  return me;
end $$;

create or replace function public.city_is_admin() returns boolean language sql stable security definer set search_path='' as $$
  select coalesce((select is_admin from public.players where user_id=(select auth.uid())),false) $$;

create or replace function public.city_edit_list(_city text default 'michael_city') returns json
language sql stable security definer set search_path='' as $$
  select coalesce(json_agg(json_build_object('id',id,'kind',kind,'data',data) order by created_at),'[]'::json)
  from public.city_edits where city=_city and (select auth.uid()) is not null $$;

create or replace function public.city_edit_save(_id uuid, _kind text, _data jsonb, _city text default 'michael_city') returns uuid
language plpgsql security definer set search_path='' as $$
declare me uuid:=public._ce_admin(); rid uuid;
begin
  if _kind not in ('road','car','npc','construction') then raise exception 'Unknown edit kind.'; end if;
  if jsonb_typeof(_data)<>'object' or length(_data::text)>8000 then raise exception 'Invalid edit data.'; end if;
  if _id is not null and exists(select 1 from public.city_edits where id=_id) then
    update public.city_edits set data=_data,kind=_kind where id=_id returning id into rid;
  else
    insert into public.city_edits(city,kind,data,created_by) values(_city,_kind,_data,me) returning id into rid;
  end if;
  return rid;
end $$;

create or replace function public.city_edit_delete(_id uuid) returns boolean
language plpgsql security definer set search_path='' as $$
declare me uuid:=public._ce_admin();
begin delete from public.city_edits where id=_id; return found; end $$;

create or replace function public.city_furn_list(_building text) returns json
language sql stable security definer set search_path='' as $$
  select coalesce(json_agg(json_build_object('key',key,'x',x,'z',z,'rot',rot)),'[]'::json)
  from public.city_furn_overrides where building=_building and (select auth.uid()) is not null $$;

create or replace function public.city_furn_set(_building text,_key text,_x numeric,_z numeric,_rot numeric) returns boolean
language plpgsql security definer set search_path='' as $$
declare me uuid:=public._ce_admin();
begin
  insert into public.city_furn_overrides(building,key,x,z,rot,updated_by) values(_building,_key,_x,_z,_rot,me)
  on conflict(building,key) do update set x=excluded.x,z=excluded.z,rot=excluded.rot,updated_by=me,updated_at=now();
  return true;
end $$;

create or replace function public.city_furn_reset(_building text,_key text default null) returns boolean
language plpgsql security definer set search_path='' as $$
declare me uuid:=public._ce_admin();
begin delete from public.city_furn_overrides where building=_building and (_key is null or key=_key); return true; end $$;

-- admin-only travel to Oasis City (and back)
create or replace function public.guard_michael_city_location_change() returns trigger
language plpgsql security definer set search_path='' as $$
declare v_old_city text; v_new_city text;
begin
  if old.location_id is not distinct from new.location_id then return new; end if;
  if new.location_id is null then return new; end if;
  if coalesce(new.is_admin,false) then return new; end if;
  select coalesce(city_id,'oasis') into v_new_city from public.locations where id=new.location_id;
  if old.location_id is not null then
    select coalesce(city_id,'oasis') into v_old_city from public.locations where id=old.location_id;
  end if;
  if v_new_city='michael_city' and coalesce(v_old_city,'oasis')<>'michael_city' then return new; end if;
  if v_old_city is null or v_new_city is null then return new; end if;
  if v_old_city<>v_new_city and v_old_city='michael_city' then
    raise exception 'Oasis City is closed for now. Michael City is the only city open.';
  end if;
  return new;
end $$;

create or replace function public.force_michael_start() returns trigger
language plpgsql security definer set search_path='' as $$
begin
  if coalesce(new.is_admin,false) and new.location_id is not null
     and exists(select 1 from public.locations where id=new.location_id and city_id='oasis') then return new; end if;
  if new.location_id is null or not exists(select 1 from public.locations where id=new.location_id and city_id='michael_city') then
    select id into new.location_id from public.locations where slug='michael-airport';
  end if;
  return new;
end $$;

create or replace function public.admin_goto_city(_city text) returns json
language plpgsql security definer set search_path='' as $$
declare me uuid:=public._ce_admin(); lid uuid; nm text;
begin
  if _city not in ('oasis','michael_city') then raise exception 'Unknown city.'; end if;
  select id,name into lid,nm from public.locations
   where slug=case _city when 'oasis' then 'oasis-airport' else 'michael-airport' end limit 1;
  if lid is null then raise exception 'City entry point not found.'; end if;
  update public.players set location_id=lid,updated_at=now() where id=me;
  return json_build_object('location_id',lid,'location_name',nm,'city',_city);
end $$;

do $$ declare f text; begin
  foreach f in array array['_ce_admin()','city_is_admin()','city_edit_list(text)','city_edit_save(uuid,text,jsonb,text)','city_edit_delete(uuid)','city_furn_list(text)','city_furn_set(text,text,numeric,numeric,numeric)','city_furn_reset(text,text)','admin_goto_city(text)'] loop
    execute format('revoke all on function public.%s from public, anon',f);
    if f<>'_ce_admin()' then execute format('grant execute on function public.%s to authenticated',f); end if;
  end loop; end $$;
