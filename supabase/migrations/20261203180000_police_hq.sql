-- Police Headquarters: server-side access (elevator / floors by rank), public reports, promotions, patrol fleet.

create table if not exists public.pd_reports (
  id uuid primary key default gen_random_uuid(),
  player_id uuid not null references public.players(id) on delete cascade,
  kind text not null check (kind in ('complaint','crime','stolen_vehicle','assistance')),
  body text not null check (length(body) between 5 and 600),
  status text not null default 'open' check (status in ('open','closed')),
  handled_by uuid references public.players(id) on delete set null,
  note text, created_at timestamptz not null default now(), closed_at timestamptz);
create index if not exists pd_reports_status on public.pd_reports(status, created_at desc);
create index if not exists pd_reports_player on public.pd_reports(player_id);
create index if not exists pd_reports_handled on public.pd_reports(handled_by);
alter table public.pd_reports enable row level security;
revoke all on public.pd_reports from anon, authenticated;

-- effective police rank: -1 = not police; admins count as the top rank
create or replace function public._pd_rank(_pid uuid) returns int language sql security definer stable set search_path='' as $$
  select case when public._is_admin_pid(_pid) then 4 else public._role_of(_pid,'police') end $$;

create or replace function public._pd_floor_min(_floor int) returns int language sql immutable set search_path='' as $$
  select case _floor when 0 then -1 when 1 then 0 when 2 then 1 when 3 then 3 else 99 end $$;

create or replace function public.police_hq_access() returns json language plpgsql security definer stable set search_path='' as $$
declare me uuid:=public._rp_me(); rk int:=public._pd_rank(me); fl int[]:='{}'; z text[]:='{}'; i int;
begin
  for i in 0..3 loop if rk>=public._pd_floor_min(i) then fl:=fl||i; end if; end loop;
  if rk>=0 then z:=z||'pd:m'::text; for i in 0..rk loop z:=z||('pd:r'||i)::text; end loop; end if;
  return json_build_object('member',rk>=0,'rank',rk,'title',(select title from public.rp_role_defs where role='police' and rank_level=least(rk,4)),'floors',fl,'zones',z);
end $$;

-- the elevator: the SERVER decides who may ride to which floor
create or replace function public.police_lift(_floor int) returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me(); rk int:=public._pd_rank(me); need int;
begin
  if _floor is null or _floor<0 or _floor>3 then raise exception 'There is no such floor.'; end if;
  if _floor=0 then return json_build_object('ok',true,'floor',0); end if;
  if rk<0 then raise exception 'Access denied: Police Department members only.'; end if;
  need:=public._pd_floor_min(_floor);
  if rk<need then raise exception 'Access denied: your rank cannot use this floor.'; end if;
  return json_build_object('ok',true,'floor',_floor);
end $$;

create or replace function public.pd_file_report(_kind text,_body text) returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me(); b text:=btrim(coalesce(_body,''));
begin
  if _kind not in ('complaint','crime','stolen_vehicle','assistance') then raise exception 'Unknown report type.'; end if;
  if length(b)<5 or length(b)>600 then raise exception 'Describe it in 5 to 600 characters.'; end if;
  perform public._rp_cd(me,'pdreport',45);
  insert into public.pd_reports(player_id,kind,body) values(me,_kind,b);
  return json_build_object('ok',true,'message',case _kind when 'assistance' then 'Help request logged. An officer will respond.' when 'stolen_vehicle' then 'Stolen vehicle report filed.' when 'complaint' then 'Complaint received and logged.' else 'Crime report filed.' end);
end $$;

create or replace function public.pd_reports_list() returns json language plpgsql security definer stable set search_path='' as $$
declare me uuid:=public._rp_me();
begin
  if public._pd_rank(me)<1 then raise exception 'Constables and above only.'; end if;
  return coalesce((select json_agg(x order by x.created_at desc) from (
    select r.id,r.kind,r.body,r.status,r.note,r.created_at,coalesce(p.display_name,p.username) as who
    from public.pd_reports r left join public.players p on p.id=r.player_id order by (r.status='open') desc, r.created_at desc limit 40) x),'[]'::json);
end $$;

create or replace function public.pd_report_close(_id uuid,_note text) returns void language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me();
begin
  if public._pd_rank(me)<1 then raise exception 'Constables and above only.'; end if;
  update public.pd_reports set status='closed',handled_by=me,note=left(coalesce(_note,''),200),closed_at=now() where id=_id and status='open';
  perform public._rp_points(me,2);
end $$;

-- promotions: Superintendents and above, only up to one rank below their own
create or replace function public.pd_promote(_target uuid,_rank int) returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me(); rk int:=public._pd_rank(me); cur int; d record;
begin
  if rk<3 then raise exception 'Rank administration is for Superintendents and above.'; end if;
  select * into d from public.rp_role_defs where role='police' and rank_level=_rank;
  if not found then raise exception 'Unknown rank.'; end if;
  if _rank>=rk then raise exception 'You can only appoint ranks below your own.'; end if;
  cur:=public._role_of(_target,'police');
  if cur<0 then raise exception 'That player is not a police officer.'; end if;
  if _target=me then raise exception 'You cannot change your own rank.'; end if;
  update public.rp_roles set rank_level=_rank,points=greatest(points,coalesce(d.min_points,0)) where player_id=_target and role='police';
  return json_build_object('ok',true,'message','Rank changed to '||d.title||'.');
end $$;

-- patrol fleet: real cars in the player's garage (hidden from the dealership: enabled = false)
insert into public.car_catalog(id,name,kind,file,price,top_speed,seats,enabled,sort) values
 ('pd_bike','Police Motorbike','glb','/models/vehicles/motorcycle.glb',0,150,2,false,90),
 ('pd_patrol','Police Patrol Car','obj','NormalCar1',0,170,4,false,91),
 ('pd_suv','Police SUV','obj','SUV',0,180,6,false,92)
on conflict (id) do nothing;

create or replace function public.pd_fleet_list() returns json language plpgsql security definer stable set search_path='' as $$
declare me uuid:=public._rp_me(); rk int:=public._pd_rank(me);
begin
  if rk<0 then raise exception 'Police Department members only.'; end if;
  return (select json_agg(json_build_object('id',c.id,'name',c.name,'min_rank',case c.id when 'pd_bike' then 0 when 'pd_patrol' then 1 else 2 end,
     'out',exists(select 1 from public.player_cars x where x.player_id=me and x.car_id=c.id)) order by c.sort) from public.car_catalog c where c.id like 'pd\_%');
end $$;

create or replace function public.pd_fleet_checkout(_id text) returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me(); rk int:=public._pd_rank(me); need int;
begin
  if _id not in ('pd_bike','pd_patrol','pd_suv') then raise exception 'Unknown police vehicle.'; end if;
  if rk<0 then raise exception 'Police Department members only.'; end if;
  need:=case _id when 'pd_bike' then 0 when 'pd_patrol' then 1 else 2 end;
  if rk<need then raise exception 'Your rank is too low for that vehicle.'; end if;
  delete from public.player_cars where player_id=me and car_id like 'pd\_%';
  insert into public.player_cars(player_id,car_id,active) values(me,_id,false);
  update public.player_cars set active=(car_id=_id) where player_id=me;
  return json_build_object('ok',true,'message','Keys issued. The vehicle is waiting in your garage and set as your active car.');
end $$;

create or replace function public.pd_fleet_return() returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me();
begin
  delete from public.player_cars where player_id=me and car_id like 'pd\_%';
  update public.player_cars set active=true where id=(select id from public.player_cars where player_id=me order by created_at limit 1)
    and not exists(select 1 from public.player_cars where player_id=me and active);
  return json_build_object('ok',true,'message','Vehicle returned to the police garage.');
end $$;

revoke all on function public._pd_rank(uuid), public._pd_floor_min(int) from anon, authenticated, public;
grant execute on function public.police_hq_access(), public.police_lift(int), public.pd_file_report(text,text), public.pd_reports_list(),
  public.pd_report_close(uuid,text), public.pd_promote(uuid,int), public.pd_fleet_list(), public.pd_fleet_checkout(text), public.pd_fleet_return() to authenticated;
revoke execute on function public.police_hq_access(), public.police_lift(int), public.pd_file_report(text,text), public.pd_reports_list(),
  public.pd_report_close(uuid,text), public.pd_promote(uuid,int), public.pd_fleet_list(), public.pd_fleet_checkout(text), public.pd_fleet_return() from anon, public;
