-- Shared interiors: every estate house and residential house holds 5 private interiors.
create table if not exists public.unit_interiors (
  building_code text not null,
  slot int not null check (slot between 1 and 5),
  area text not null check (area in ('estate','residential')),
  owner_player_id uuid references public.players(id) on delete set null,
  mode text check (mode in ('owned','rented')),
  rent_until timestamptz,
  primary key (building_code, slot)
);
create table if not exists public.unit_invites (
  building_code text not null, slot int not null,
  guest_player_id uuid not null references public.players(id) on delete cascade,
  expires_at timestamptz not null default now() + interval '24 hours',
  primary key (building_code, slot, guest_player_id)
);
create table if not exists public.unit_knocks (
  id uuid primary key default gen_random_uuid(),
  building_code text not null, slot int not null,
  visitor_id uuid not null references public.players(id) on delete cascade,
  visitor_name text not null,
  status text not null default 'pending' check (status in ('pending','accepted','declined')),
  created_at timestamptz not null default now()
);
alter table public.unit_interiors enable row level security;
alter table public.unit_invites enable row level security;
alter table public.unit_knocks enable row level security;
revoke all on public.unit_interiors, public.unit_invites, public.unit_knocks from anon, authenticated;

insert into public.unit_interiors(building_code,slot,area)
select 'est-'||lpad(b::text,2,'0'), s, 'estate' from generate_series(1,20) b, generate_series(1,5) s
on conflict do nothing;
insert into public.unit_interiors(building_code,slot,area)
select 'res-'||lpad(b::text,2,'0'), s, 'residential' from generate_series(1,12) b, generate_series(1,5) s
on conflict do nothing;

create or replace function public._unit_me() returns uuid language sql security definer stable set search_path='' as $$
  select id from public.players where user_id=(select auth.uid()) $$;
revoke all on function public._unit_me() from public, anon, authenticated;
create or replace function public._unit_active(_mode text,_until timestamptz) returns boolean language sql immutable set search_path='' as $$
  select _mode='owned' or (_mode='rented' and _until>now()) $$;

create or replace function public.unit_panel(_code text) returns json
language plpgsql security definer stable set search_path='' as $$
declare me uuid:=public._unit_me();
begin
  if me is null then raise exception 'Sign in first.'; end if;
  return json_build_object('code',_code,'slots',coalesce((select json_agg(json_build_object(
    'slot',u.slot,
    'state',case when not public._unit_active(u.mode,u.rent_until) or u.owner_player_id is null then 'vacant'
                 when u.owner_player_id=me then 'mine' else 'taken' end,
    'owner_name',case when public._unit_active(u.mode,u.rent_until) then (select coalesce(p.display_name,p.username) from public.players p where p.id=u.owner_player_id) end,
    'mode',u.mode,'rent_until',u.rent_until,
    'invited',exists(select 1 from public.unit_invites i where i.building_code=u.building_code and i.slot=u.slot and i.guest_player_id=me and i.expires_at>now())
  ) order by u.slot) from public.unit_interiors u where u.building_code=_code),'[]'::json));
end $$;

create or replace function public.unit_enter(_code text,_slot int) returns json
language plpgsql security definer set search_path='' as $$
declare me uuid:=public._unit_me(); u public.unit_interiors;
begin
  if me is null then raise exception 'Sign in first.'; end if;
  select * into u from public.unit_interiors where building_code=_code and slot=_slot;
  if not found then raise exception 'No such interior.'; end if;
  if not public._unit_active(u.mode,u.rent_until) or u.owner_player_id is null then raise exception 'Nobody lives here. It is available to rent at the Auction House.'; end if;
  if u.owner_player_id=me then return json_build_object('ok',true,'who','owner'); end if;
  if exists(select 1 from public.unit_invites i where i.building_code=_code and i.slot=_slot and i.guest_player_id=me and i.expires_at>now())
     or exists(select 1 from public.unit_knocks k where k.building_code=_code and k.slot=_slot and k.visitor_id=me and k.status='accepted' and k.created_at>now()-interval '15 minutes')
  then return json_build_object('ok',true,'who','guest'); end if;
  raise exception 'You cannot enter. Knock and wait for the owner to open the door.';
end $$;

create or replace function public.unit_knock(_code text,_slot int) returns uuid
language plpgsql security definer set search_path='' as $$
declare me uuid:=public._unit_me(); u public.unit_interiors; nm text; kid uuid;
begin
  if me is null then raise exception 'Sign in first.'; end if;
  select * into u from public.unit_interiors where building_code=_code and slot=_slot;
  if not found or u.owner_player_id is null or not public._unit_active(u.mode,u.rent_until) then raise exception 'Nobody lives here.'; end if;
  if u.owner_player_id=me then raise exception 'This is your own interior.'; end if;
  select coalesce(display_name,username) into nm from public.players where id=me;
  delete from public.unit_knocks where visitor_id=me and building_code=_code and slot=_slot and status='pending';
  insert into public.unit_knocks(building_code,slot,visitor_id,visitor_name) values(_code,_slot,me,nm) returning id into kid;
  return kid;
end $$;

create or replace function public.unit_knock_status(_id uuid) returns text
language sql security definer stable set search_path='' as $$
  select status from public.unit_knocks where id=_id and visitor_id=public._unit_me() $$;

create or replace function public.unit_pending_knocks() returns json
language sql security definer stable set search_path='' as $$
  select coalesce(json_agg(json_build_object('id',k.id,'building_code',k.building_code,'slot',k.slot,'visitor_name',k.visitor_name) order by k.created_at),'[]'::json)
  from public.unit_knocks k join public.unit_interiors u on u.building_code=k.building_code and u.slot=k.slot
  where k.status='pending' and k.created_at>now()-interval '2 minutes' and u.owner_player_id=public._unit_me() $$;

create or replace function public.unit_respond_knock(_id uuid,_accept boolean) returns void
language plpgsql security definer set search_path='' as $$
begin
  update public.unit_knocks k set status=case when _accept then 'accepted' else 'declined' end
  from public.unit_interiors u
  where k.id=_id and u.building_code=k.building_code and u.slot=k.slot and u.owner_player_id=public._unit_me();
end $$;

create or replace function public.unit_invite(_code text,_slot int,_username text) returns json
language plpgsql security definer set search_path='' as $$
declare me uuid:=public._unit_me(); g uuid;
begin
  if not exists(select 1 from public.unit_interiors where building_code=_code and slot=_slot and owner_player_id=me and public._unit_active(mode,rent_until)) then raise exception 'You do not own this interior.'; end if;
  select id into g from public.players where lower(username)=lower(regexp_replace(coalesce(_username,''),'^@',''));
  if g is null then raise exception 'No player with that username.'; end if;
  if g=me then raise exception 'You cannot invite yourself.'; end if;
  insert into public.unit_invites(building_code,slot,guest_player_id) values(_code,_slot,g)
  on conflict (building_code,slot,guest_player_id) do update set expires_at=now()+interval '24 hours';
  return json_build_object('ok',true,'message','Invitation sent. They can enter for 24 hours.');
end $$;

-- Auction House offices (player must be standing in the Auction House) ---------------------------------
create or replace function public._unit_price(_area text,_what text) returns bigint language sql immutable set search_path='' as $$
  select case when _area='estate' then (case _what when 'rent' then 120000 else 20000000 end)
              else (case _what when 'rent' then 45000 else 7500000 end) end::bigint $$;

create or replace function public.unit_market(_area text) returns json
language plpgsql security definer stable set search_path='' as $$
begin
  if public._unit_me() is null then raise exception 'Sign in first.'; end if;
  return json_build_object('rent_price',public._unit_price(_area,'rent'),'buy_price',public._unit_price(_area,'buy'),
   'buildings',coalesce((select json_agg(json_build_object('code',b.building_code,'vacant',b.vacant,'slots',b.slots) order by b.building_code)
     from (select u.building_code,
       count(*) filter (where u.owner_player_id is null or not public._unit_active(u.mode,u.rent_until)) vacant,
       json_agg(json_build_object('slot',u.slot,'vacant',(u.owner_player_id is null or not public._unit_active(u.mode,u.rent_until))) order by u.slot) slots
       from public.unit_interiors u where u.area=_area group by u.building_code) b),'[]'::json));
end $$;

create or replace function public.unit_rent_interior(_code text,_slot int) returns json
language plpgsql security definer set search_path='' as $$
declare r record; u public.unit_interiors; price bigint;
begin
  select * into r from public._auction_player();
  select * into u from public.unit_interiors where building_code=_code and slot=_slot for update;
  if not found then raise exception 'No such interior.'; end if;
  if public._unit_active(u.mode,u.rent_until) and u.owner_player_id is not null then raise exception 'That interior is already taken.'; end if;
  price:=public._unit_price(u.area,'rent');
  perform public._uni_pay(r.pid,r.uid,price,'unit_rent',json_build_object('building',_code,'slot',_slot)::jsonb);
  update public.unit_interiors set owner_player_id=r.pid,mode='rented',rent_until=now()+interval '30 days' where building_code=_code and slot=_slot;
  return json_build_object('ok',true,'message','You now rent interior '||_slot||' in '||_code||' for 30 days.');
end $$;

create or replace function public.unit_buy_building(_code text) returns json
language plpgsql security definer set search_path='' as $$
declare r record; area_ text; price bigint;
begin
  select * into r from public._auction_player();
  select area into area_ from public.unit_interiors where building_code=_code limit 1;
  if area_ is null then raise exception 'No such building.'; end if;
  perform 1 from public.unit_interiors where building_code=_code for update;
  if exists(select 1 from public.unit_interiors where building_code=_code and owner_player_id is not null and public._unit_active(mode,rent_until)) then
    raise exception 'A whole building can only be bought while all 5 interiors are empty.'; end if;
  price:=public._unit_price(area_,'buy');
  perform public._uni_pay(r.pid,r.uid,price,'unit_buy_building',json_build_object('building',_code)::jsonb);
  update public.unit_interiors set owner_player_id=r.pid,mode='owned',rent_until=null where building_code=_code;
  return json_build_object('ok',true,'message','You now own the whole building '||_code||'.');
end $$;

create or replace function public.unit_dues() returns json
language plpgsql security definer stable set search_path='' as $$
declare me uuid:=public._unit_me();
begin
  if me is null then raise exception 'Sign in first.'; end if;
  return coalesce((select json_agg(json_build_object('building_code',u.building_code,'slot',u.slot,'area',u.area,'mode',u.mode,
    'rent_until',u.rent_until,'price',public._unit_price(u.area,'rent')) order by u.building_code,u.slot)
    from public.unit_interiors u where u.owner_player_id=me and public._unit_active(u.mode,u.rent_until)),'[]'::json);
end $$;

create or replace function public.unit_pay_dues(_code text,_slot int) returns json
language plpgsql security definer set search_path='' as $$
declare r record; u public.unit_interiors;
begin
  select * into r from public._auction_player();
  select * into u from public.unit_interiors where building_code=_code and slot=_slot and owner_player_id=r.pid and mode='rented' for update;
  if not found then raise exception 'You do not rent that interior.'; end if;
  perform public._uni_pay(r.pid,r.uid,public._unit_price(u.area,'rent'),'unit_rent_due',json_build_object('building',_code,'slot',_slot)::jsonb);
  update public.unit_interiors set rent_until=greatest(coalesce(rent_until,now()),now())+interval '30 days' where building_code=_code and slot=_slot;
  return json_build_object('ok',true,'message','Rent paid. Extended by 30 days.');
end $$;

revoke all on function public.unit_panel(text),public.unit_enter(text,int),public.unit_knock(text,int),public.unit_knock_status(uuid),
  public.unit_pending_knocks(),public.unit_respond_knock(uuid,boolean),public.unit_invite(text,int,text),public.unit_market(text),
  public.unit_rent_interior(text,int),public.unit_buy_building(text),public.unit_dues(),public.unit_pay_dues(text,int) from public,anon;
grant execute on function public.unit_panel(text),public.unit_enter(text,int),public.unit_knock(text,int),public.unit_knock_status(uuid),
  public.unit_pending_knocks(),public.unit_respond_knock(uuid,boolean),public.unit_invite(text,int,text),public.unit_market(text),
  public.unit_rent_interior(text,int),public.unit_buy_building(text),public.unit_dues(),public.unit_pay_dues(text,int) to authenticated;
