-- Nightclub: admin playlist, spray money, bottle service, drinks, showdowns with a hype queue.
create table if not exists public.club_tracks (
  id uuid primary key default gen_random_uuid(), title text not null, url text not null, path text, added_by uuid, created_at timestamptz not null default now());
create table if not exists public.club_now (id int primary key default 1 check (id=1), track_id uuid, started_at timestamptz not null default now());
insert into public.club_now(id) values (1) on conflict do nothing;
create table if not exists public.club_bottles (id text primary key, name text not null, price bigint not null, tier int not null, icon text not null, sort int not null default 0);
create table if not exists public.club_events (
  id uuid primary key default gen_random_uuid(), club_slug text not null, kind text not null check (kind in ('spray','bottle','drink','showdown')),
  player_id uuid not null references public.players(id) on delete cascade, player_name text not null,
  target_id uuid, target_name text, amount bigint not null default 0, item text, tier int not null default 1,
  x double precision, z double precision, show_at timestamptz not null, ends_at timestamptz not null, created_at timestamptz not null default now());
create index if not exists club_events_club on public.club_events(club_slug, ends_at);
create table if not exists public.club_cooldown (player_id uuid primary key references public.players(id) on delete cascade, last_at timestamptz not null);
create table if not exists public.club_showdowns (
  id uuid primary key default gen_random_uuid(), club_slug text not null,
  challenger_id uuid not null references public.players(id) on delete cascade, challenger_name text not null,
  opponent_id uuid not null references public.players(id) on delete cascade, opponent_name text not null,
  status text not null default 'pending' check (status in ('pending','active','done','declined')),
  started_at timestamptz, ends_at timestamptz, votes_c int not null default 0, votes_o int not null default 0, created_at timestamptz not null default now());
create table if not exists public.club_showdown_votes (showdown_id uuid references public.club_showdowns(id) on delete cascade, voter_id uuid references public.players(id) on delete cascade, side text not null, primary key (showdown_id, voter_id));
alter table public.club_tracks enable row level security; alter table public.club_now enable row level security; alter table public.club_bottles enable row level security;
alter table public.club_events enable row level security; alter table public.club_cooldown enable row level security;
alter table public.club_showdowns enable row level security; alter table public.club_showdown_votes enable row level security;
revoke all on public.club_tracks, public.club_now, public.club_bottles, public.club_events, public.club_cooldown, public.club_showdowns, public.club_showdown_votes from anon, authenticated;

insert into public.club_bottles(id,name,price,tier,icon,sort) values
 ('belaire','Belaire Rosé',150000,1,'🍾',1),
 ('henny','Hennessy VSOP',300000,2,'🥃',2),
 ('moet','Moët & Chandon Impérial',600000,2,'🍾',3),
 ('dom','Dom Pérignon (Dorime)',2000000,3,'🍾',4),
 ('spades','Ace of Spades Brut Gold',5000000,4,'♠️',5),
 ('louis','Louis XIII Cognac',15000000,5,'👑',6),
 ('crown','The Presidential Crown Magnum',50000000,6,'💎',7)
on conflict (id) do nothing;

-- music storage (public read, admin write)
insert into storage.buckets (id,name,public) values ('club-music','club-music',true) on conflict (id) do nothing;
grant execute on function public._is_game_admin() to authenticated;
drop policy if exists "club music public read" on storage.objects;
drop policy if exists "club music admin write" on storage.objects;
drop policy if exists "club music admin delete" on storage.objects;
create policy "club music public read" on storage.objects for select using (bucket_id='club-music');
create policy "club music admin write" on storage.objects for insert to authenticated with check (bucket_id='club-music' and public._is_game_admin());
create policy "club music admin delete" on storage.objects for delete to authenticated using (bucket_id='club-music' and public._is_game_admin());

create or replace function public.club_playlist() returns json
language plpgsql security definer set search_path='' as $$
begin
  if (select auth.uid()) is null then raise exception 'Sign in first.'; end if;
  return json_build_object('server_now',now(),
    'now',(select json_build_object('track_id',track_id,'started_at',started_at) from public.club_now where id=1),
    'tracks',coalesce((select json_agg(json_build_object('id',t.id,'title',t.title,'url',t.url) order by t.created_at) from public.club_tracks t),'[]'::json));
end $$;
create or replace function public.admin_club_add_track(_title text,_url text,_path text) returns uuid
language plpgsql security definer set search_path='' as $$
declare nid uuid;
begin
  if not public._is_game_admin() then raise exception 'Admins only.'; end if;
  insert into public.club_tracks(title,url,path,added_by) values(left(_title,80),_url,_path,public._unit_me()) returning id into nid;
  update public.club_now set track_id=nid,started_at=now() where id=1 and (track_id is null or not exists(select 1 from public.club_tracks where id=track_id));
  return nid;
end $$;
create or replace function public.admin_club_remove_track(_id uuid) returns void
language plpgsql security definer set search_path='' as $$
begin
  if not public._is_game_admin() then raise exception 'Admins only.'; end if;
  delete from public.club_tracks where id=_id;
  update public.club_now set track_id=(select id from public.club_tracks order by created_at limit 1),started_at=now() where id=1 and (track_id=_id or track_id is null);
end $$;
create or replace function public.admin_club_play(_id uuid) returns void
language plpgsql security definer set search_path='' as $$
begin
  if not public._is_game_admin() then raise exception 'Admins only.'; end if;
  update public.club_now set track_id=_id,started_at=now() where id=1;
end $$;
create or replace function public.club_next(_prev uuid) returns void
language plpgsql security definer set search_path='' as $$
declare cur uuid; nxt uuid; pc timestamptz;
begin
  select track_id into cur from public.club_now where id=1 for update;
  if cur is distinct from _prev then return; end if;
  select created_at into pc from public.club_tracks where id=cur;
  select id into nxt from public.club_tracks where created_at>coalesce(pc,'-infinity') order by created_at limit 1;
  if nxt is null then select id into nxt from public.club_tracks order by created_at limit 1; end if;
  update public.club_now set track_id=nxt,started_at=now() where id=1;
end $$;

create or replace function public._club_hype(_slug text,_kind text,_me uuid,_target uuid,_amount bigint,_item text,_tier int,_x double precision,_z double precision) returns void
language plpgsql security definer set search_path='' as $$
declare mn text; tn text; last_at timestamptz; start_at timestamptz; dur int;
begin
  select c.last_at into last_at from public.club_cooldown c where c.player_id=_me for update;
  if last_at is not null and last_at>now()-interval '30 seconds' then
    raise exception 'Cool down: wait % more seconds before your next hype.', ceil(extract(epoch from (last_at+interval '30 seconds'-now())))::int; end if;
  insert into public.club_cooldown(player_id,last_at) values(_me,now()) on conflict (player_id) do update set last_at=excluded.last_at;
  select coalesce(display_name,username) into mn from public.players where id=_me;
  if _target is not null then select coalesce(display_name,username) into tn from public.players where id=_target; end if;
  delete from public.club_events where ends_at<now()-interval '1 hour';
  select greatest(now(),coalesce(max(ends_at),now())) into start_at from public.club_events where club_slug=_slug and ends_at>now();
  dur:=case _kind when 'bottle' then 10+_tier*3 when 'spray' then 7+_tier*3 when 'drink' then 8 else 12 end;
  insert into public.club_events(club_slug,kind,player_id,player_name,target_id,target_name,amount,item,tier,x,z,show_at,ends_at)
  values(_slug,_kind,_me,mn,_target,tn,_amount,_item,_tier,_x,_z,start_at,start_at+make_interval(secs=>dur));
end $$;
revoke all on function public._club_hype(text,text,uuid,uuid,bigint,text,int,double precision,double precision) from public,anon,authenticated;

create or replace function public.club_spray(_slug text,_amount bigint,_target uuid,_x double precision,_z double precision) returns json
language plpgsql security definer set search_path='' as $$
declare me uuid:=public._unit_me(); b bigint; t int;
begin
  if me is null then raise exception 'Sign in first.'; end if;
  if _amount<1000 then raise exception 'The minimum spray is ₦1,000.'; end if;
  if _amount>100000000 then raise exception 'The maximum spray is ₦100,000,000.'; end if;
  t:=case when _amount<10000 then 1 when _amount<100000 then 2 when _amount<1000000 then 3 when _amount<10000000 then 4 else 5 end;
  perform public._club_hype(_slug,'spray',me,_target,_amount,null,t,_x,_z);
  if _target is not null and _target<>me then
    select balance into b from public.players where id=me for update;
    if b<_amount then raise exception 'Not enough money.'; end if;
    update public.players set balance=balance-_amount where id=me;
    update public.players set balance=balance+_amount where id=_target;
  else
    perform public._uni_pay(me,(select auth.uid()),_amount,'club_spray',json_build_object('club',_slug)::jsonb);
  end if;
  return json_build_object('ok',true,'tier',t);
end $$;
create or replace function public.club_order_bottle(_slug text,_bottle text,_target uuid,_x double precision,_z double precision) returns json
language plpgsql security definer set search_path='' as $$
declare me uuid:=public._unit_me(); bt public.club_bottles;
begin
  if me is null then raise exception 'Sign in first.'; end if;
  select * into bt from public.club_bottles where id=_bottle;
  if not found then raise exception 'That bottle is not on the menu.'; end if;
  perform public._club_hype(_slug,'bottle',me,_target,bt.price,bt.name,bt.tier,_x,_z);
  perform public._uni_pay(me,(select auth.uid()),bt.price,'club_bottle',json_build_object('club',_slug,'bottle',bt.id)::jsonb);
  return json_build_object('ok',true,'tier',bt.tier);
end $$;
create or replace function public.club_buy_drink(_slug text,_target uuid,_x double precision,_z double precision) returns json
language plpgsql security definer set search_path='' as $$
declare me uuid:=public._unit_me();
begin
  if me is null then raise exception 'Sign in first.'; end if;
  if _target is null then raise exception 'Pick someone to buy a drink for.'; end if;
  perform public._club_hype(_slug,'drink',me,_target,15000,'Cold drink',1,_x,_z);
  perform public._uni_pay(me,(select auth.uid()),15000,'club_drink',json_build_object('club',_slug)::jsonb);
  return json_build_object('ok',true);
end $$;
create or replace function public.club_bottles_list() returns json
language sql security definer stable set search_path='' as $$ select coalesce(json_agg(b order by b.sort),'[]'::json) from public.club_bottles b $$;

create or replace function public.club_showdown_challenge(_slug text,_target uuid) returns json
language plpgsql security definer set search_path='' as $$
declare me uuid:=public._unit_me(); mn text; tn text; sid uuid;
begin
  if me is null then raise exception 'Sign in first.'; end if;
  if _target is null or _target=me then raise exception 'Pick another player to challenge.'; end if;
  if exists(select 1 from public.club_showdowns where club_slug=_slug and status in ('pending','active') and (ends_at is null or ends_at>now()) and created_at>now()-interval '2 minutes') then raise exception 'A showdown is already on. Wait for it to end.'; end if;
  select coalesce(display_name,username) into mn from public.players where id=me;
  select coalesce(display_name,username) into tn from public.players where id=_target;
  insert into public.club_showdowns(club_slug,challenger_id,challenger_name,opponent_id,opponent_name) values(_slug,me,mn,_target,tn) returning id into sid;
  return json_build_object('ok',true,'id',sid);
end $$;
create or replace function public.club_showdown_respond(_id uuid,_accept boolean) returns void
language plpgsql security definer set search_path='' as $$
begin
  update public.club_showdowns set status=case when _accept then 'active' else 'declined' end,
    started_at=case when _accept then now() end, ends_at=case when _accept then now()+interval '30 seconds' end
  where id=_id and opponent_id=public._unit_me() and status='pending';
end $$;
create or replace function public.club_showdown_vote(_id uuid,_side text) returns void
language plpgsql security definer set search_path='' as $$
declare me uuid:=public._unit_me(); s public.club_showdowns;
begin
  select * into s from public.club_showdowns where id=_id and status='active' and ends_at>now();
  if not found then raise exception 'That showdown is over.'; end if;
  if me in (s.challenger_id,s.opponent_id) then raise exception 'Dancers cannot vote.'; end if;
  insert into public.club_showdown_votes(showdown_id,voter_id,side) values(_id,me,case when _side='c' then 'c' else 'o' end);
  update public.club_showdowns set votes_c=votes_c+(case when _side='c' then 1 else 0 end), votes_o=votes_o+(case when _side='c' then 0 else 1 end) where id=_id;
exception when unique_violation then raise exception 'You already voted.';
end $$;

create or replace function public.club_feed(_slug text) returns json
language plpgsql security definer set search_path='' as $$
declare me uuid:=public._unit_me(); sd record; winner text; cd int;
begin
  if me is null then raise exception 'Sign in first.'; end if;
  -- finish any showdown whose time is up
  for sd in select * from public.club_showdowns where club_slug=_slug and status='active' and ends_at<=now() loop
    winner:=case when sd.votes_c>=sd.votes_o then sd.challenger_name else sd.opponent_name end;
    update public.club_showdowns set status='done' where id=sd.id;
    insert into public.club_events(club_slug,kind,player_id,player_name,target_id,target_name,amount,item,tier,show_at,ends_at)
    values(_slug,'showdown',case when sd.votes_c>=sd.votes_o then sd.challenger_id else sd.opponent_id end,winner,null,sd.challenger_name||' vs '||sd.opponent_name,0,
      'Showdown winner · '||sd.votes_c||'-'||sd.votes_o,3,now(),now()+interval '12 seconds');
  end loop;
  update public.club_showdowns set status='declined' where club_slug=_slug and status='pending' and created_at<now()-interval '90 seconds';
  select greatest(0,ceil(extract(epoch from (last_at+interval '30 seconds'-now())))::int) into cd from public.club_cooldown where player_id=me;
  return json_build_object('server_now',now(),'cooldown',coalesce(cd,0),
    'events',coalesce((select json_agg(json_build_object('id',e.id,'kind',e.kind,'player_id',e.player_id,'player_name',e.player_name,'target_id',e.target_id,'target_name',e.target_name,
        'amount',e.amount,'item',e.item,'tier',e.tier,'x',e.x,'z',e.z,'show_at',e.show_at,'ends_at',e.ends_at) order by e.show_at)
        from public.club_events e where e.club_slug=_slug and e.ends_at>now()),'[]'::json),
    'showdown',(select json_build_object('id',s.id,'status',s.status,'challenger',s.challenger_name,'opponent',s.opponent_name,'challenger_id',s.challenger_id,'opponent_id',s.opponent_id,
        'votes_c',s.votes_c,'votes_o',s.votes_o,'ends_at',s.ends_at)
        from public.club_showdowns s where s.club_slug=_slug and s.status in ('pending','active') order by s.created_at desc limit 1));
end $$;

revoke all on function public.club_playlist(),public.admin_club_add_track(text,text,text),public.admin_club_remove_track(uuid),public.admin_club_play(uuid),public.club_next(uuid),
  public.club_spray(text,bigint,uuid,double precision,double precision),public.club_order_bottle(text,text,uuid,double precision,double precision),
  public.club_buy_drink(text,uuid,double precision,double precision),public.club_bottles_list(),public.club_showdown_challenge(text,uuid),
  public.club_showdown_respond(uuid,boolean),public.club_showdown_vote(uuid,text),public.club_feed(text) from public,anon;
grant execute on function public.club_playlist(),public.admin_club_add_track(text,text,text),public.admin_club_remove_track(uuid),public.admin_club_play(uuid),public.club_next(uuid),
  public.club_spray(text,bigint,uuid,double precision,double precision),public.club_order_bottle(text,text,uuid,double precision,double precision),
  public.club_buy_drink(text,uuid,double precision,double precision),public.club_bottles_list(),public.club_showdown_challenge(text,uuid),
  public.club_showdown_respond(uuid,boolean),public.club_showdown_vote(uuid,text),public.club_feed(text) to authenticated;
