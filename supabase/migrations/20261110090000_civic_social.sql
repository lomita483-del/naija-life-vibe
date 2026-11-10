-- Social/fun layer: love, P2P, brawls, casino, stadium matches & betting, leaderboard.
create table if not exists public.rp_love(
  id uuid primary key default gen_random_uuid(), a uuid not null references public.players(id) on delete cascade,
  b uuid not null references public.players(id) on delete cascade, status text not null default 'dating',
  affection int not null default 10, since timestamptz not null default now());
create unique index if not exists rp_love_a on public.rp_love(a);
create unique index if not exists rp_love_b on public.rp_love(b);
create table if not exists public.rp_love_req(
  id uuid primary key default gen_random_uuid(), from_id uuid not null references public.players(id) on delete cascade,
  to_id uuid not null references public.players(id) on delete cascade, kind text not null,
  status text not null default 'pending', created_at timestamptz not null default now());
create table if not exists public.p2p_requests(
  id uuid primary key default gen_random_uuid(), from_id uuid not null references public.players(id) on delete cascade,
  to_id uuid not null references public.players(id) on delete cascade, amount bigint not null check(amount>0),
  note text not null default '', status text not null default 'pending', created_at timestamptz not null default now());
create table if not exists public.rp_duels(
  id uuid primary key default gen_random_uuid(), challenger uuid not null references public.players(id) on delete cascade,
  opponent uuid not null references public.players(id) on delete cascade, stake bigint not null default 0,
  status text not null default 'pending', winner uuid, log text, created_at timestamptz not null default now());
create table if not exists public.stadium_matches(
  id uuid primary key default gen_random_uuid(), home text not null, away text not null,
  odds_home numeric not null, odds_draw numeric not null, odds_away numeric not null,
  kickoff timestamptz not null, status text not null default 'open', hg int, ag int,
  cheer_home int not null default 0, cheer_away int not null default 0, created_at timestamptz not null default now());
create table if not exists public.stadium_bets(
  id uuid primary key default gen_random_uuid(), match_id uuid not null references public.stadium_matches(id) on delete cascade,
  player_id uuid not null references public.players(id) on delete cascade, pick text not null, stake bigint not null,
  odds numeric not null, payout bigint, created_at timestamptz not null default now());
create index if not exists stadium_bets_m on public.stadium_bets(match_id);
create index if not exists stadium_bets_p on public.stadium_bets(player_id);
do $$ declare t text; begin
 foreach t in array array['rp_love','rp_love_req','p2p_requests','rp_duels','stadium_matches','stadium_bets'] loop
  execute format('alter table public.%I enable row level security',t);
  execute format('revoke all on public.%I from anon, authenticated',t);
 end loop; end $$;

create table if not exists public.rp_notify(
  id bigserial primary key, player_id uuid not null references public.players(id) on delete cascade,
  title text not null, body text not null, created_at timestamptz not null default now());
create index if not exists rp_notify_p on public.rp_notify(player_id,created_at desc);
alter table public.rp_notify enable row level security; revoke all on public.rp_notify from anon, authenticated;
create or replace function public._notify(_pid uuid,_title text,_body text) returns void language sql security definer set search_path='' as $$
  insert into public.rp_notify(player_id,title,body) values(_pid,left(_title,80),left(_body,300)) $$;
revoke all on function public._notify(uuid,text,text) from public, anon, authenticated;
create or replace function public.rp_inbox() returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me();
begin
  return coalesce((select json_agg(json_build_object('id',n.id,'title',n.title,'body',n.body,'at',n.created_at) order by n.id desc)
    from (select * from public.rp_notify where player_id=me order by id desc limit 30) n),'[]'::json);
end $$;
create or replace function public.rp_inbox_clear() returns void language plpgsql security definer set search_path='' as $$
begin delete from public.rp_notify where player_id=public._rp_me(); end $$;
revoke all on function public.rp_inbox() from public, anon; grant execute on function public.rp_inbox() to authenticated;
revoke all on function public.rp_inbox_clear() from public, anon; grant execute on function public.rp_inbox_clear() to authenticated;

-- LOVE ---------------------------------------------------------------------
create or replace function public.love_overview() returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me(); l public.rp_love; o uuid;
begin
  select * into l from public.rp_love where a=me or b=me;
  o:=case when l.id is null then null when l.a=me then l.b else l.a end;
  return json_build_object(
   'partner', case when o is null then null else json_build_object('id',o,'name',public._rp_pname(o)) end,
   'status', l.status, 'affection', l.affection, 'since', l.since,
   'incoming', coalesce((select json_agg(json_build_object('id',r.id,'kind',r.kind,'from',public._rp_pname(r.from_id)) order by r.created_at desc)
      from public.rp_love_req r where r.to_id=me and r.status='pending'),'[]'::json),
   'outgoing', coalesce((select json_agg(json_build_object('id',r.id,'kind',r.kind,'to',public._rp_pname(r.to_id)) order by r.created_at desc)
      from public.rp_love_req r where r.from_id=me and r.status='pending'),'[]'::json));
end $$;

create or replace function public.love_request(_target uuid,_kind text) returns void language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me(); l public.rp_love;
begin
  perform public._rp_free(me);
  if _target=me then raise exception 'Pick someone else.'; end if;
  if _kind not in ('date','engage','marry') then raise exception 'Bad request.'; end if;
  if not exists(select 1 from public.players where id=_target) then raise exception 'Player not found.'; end if;
  select * into l from public.rp_love where a=me or b=me;
  if _kind='date' and l.id is not null then raise exception 'You are already in a relationship.'; end if;
  if _kind<>'date' and (l.id is null or (l.a<>_target and l.b<>_target)) then raise exception 'Only your partner can get this request.'; end if;
  if _kind='engage' and l.status<>'dating' then raise exception 'You must be dating first.'; end if;
  if _kind='marry' and l.status<>'engaged' then raise exception 'You must be engaged first.'; end if;
  if _kind='date' and exists(select 1 from public.rp_love where a=_target or b=_target) then raise exception 'That player is taken.'; end if;
  perform public._rp_cd(me,'love_req',20);
  update public.rp_love_req set status='cancelled' where from_id=me and to_id=_target and status='pending';
  insert into public.rp_love_req(from_id,to_id,kind) values(me,_target,_kind);
  perform public._notify(_target,'Love request',public._rp_pname(me)||' sent you a '||_kind||' request.');
end $$;

create or replace function public.love_respond(_id uuid,_accept boolean) returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me(); r public.rp_love_req; l public.rp_love;
begin
  select * into r from public.rp_love_req where id=_id and to_id=me and status='pending' for update;
  if r.id is null then raise exception 'Request not found.'; end if;
  if not _accept then update public.rp_love_req set status='declined' where id=_id; return json_build_object('ok',true,'accepted',false); end if;
  if r.kind='date' then
    if exists(select 1 from public.rp_love where a in(me,r.from_id) or b in(me,r.from_id)) then raise exception 'One of you is already taken.'; end if;
    insert into public.rp_love(a,b) values(r.from_id,me);
  elsif r.kind='engage' then
    update public.rp_love set status='engaged',affection=affection+20 where (a=me and b=r.from_id) or (b=me and a=r.from_id);
  else
    perform public._rp_need_at(me,'michael-city-hall','City Hall (wedding registry)');
    perform public._rp_need_at(r.from_id,'michael-city-hall','City Hall (wedding registry)');
    perform public._rp_pay_treasury(r.from_id,200000,'wedding_fee');
    update public.rp_love set status='married',affection=affection+50 where (a=me and b=r.from_id) or (b=me and a=r.from_id);
  end if;
  update public.rp_love_req set status='accepted' where id=_id;
  perform public._notify(r.from_id,'Love',public._rp_pname(me)||' said YES to your '||r.kind||'!');
  return json_build_object('ok',true,'accepted',true);
end $$;

create or replace function public.love_activity(_kind text) returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me(); l public.rp_love; cost bigint; gain int; slug text;
begin
  perform public._rp_free(me);
  select * into l from public.rp_love where a=me or b=me;
  if l.id is null then raise exception 'You need a partner first.'; end if;
  if _kind='dinner' then cost:=30000; gain:=8; slug:='michael-social-grounds';
  elsif _kind='gift' then cost:=50000; gain:=12; slug:=null;
  elsif _kind='casino_night' then cost:=80000; gain:=15; slug:='michael-casino';
  else raise exception 'Unknown activity.'; end if;
  if slug is not null then perform public._rp_need_at(me,slug,'date spot'); end if;
  perform public._rp_cd(me,'love_'||_kind,300);
  perform public._rp_pay_treasury(me,cost,'love_'||_kind);
  update public.rp_love set affection=least(1000,affection+gain) where id=l.id;
  update public.players set energy=least(100,energy+5), clout_points=coalesce(clout_points,0)+1 where id=me;
  return json_build_object('ok',true,'affection',l.affection+gain,'cost',cost);
end $$;

create or replace function public.love_end() returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me(); l public.rp_love;
begin
  select * into l from public.rp_love where a=me or b=me for update;
  if l.id is null then raise exception 'You have no partner.'; end if;
  if l.status='married' then perform public._rp_pay_treasury(me,500000,'divorce_fee'); end if;
  delete from public.rp_love where id=l.id;
  perform public._notify(case when l.a=me then l.b else l.a end,'Love',public._rp_pname(me)||' ended the relationship.');
  return json_build_object('ok',true);
end $$;

-- P2P ---------------------------------------------------------------------
create or replace function public.p2p_send(_target uuid,_amt bigint,_note text) returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me(); b bigint;
begin
  perform public._rp_free(me);
  if _target=me then raise exception 'You cannot pay yourself.'; end if;
  if _amt<=0 or _amt>100000000 then raise exception 'Invalid amount.'; end if;
  if not exists(select 1 from public.players where id=_target) then raise exception 'Player not found.'; end if;
  perform public._rp_cd(me,'p2p',3);
  select balance into b from public.players where id=me for update;
  if b<_amt then raise exception 'Not enough money.'; end if;
  update public.players set balance=balance-_amt where id=me;
  update public.players set balance=balance+_amt where id=_target;
  perform public._notify(_target,'Money received','You received ₦'||_amt||' from '||public._rp_pname(me)||case when coalesce(_note,'')<>'' then ' — '||left(_note,80) else '' end);
  return json_build_object('ok',true);
end $$;

create or replace function public.p2p_request(_target uuid,_amt bigint,_note text) returns void language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me();
begin
  if _target=me then raise exception 'Pick someone else.'; end if;
  if _amt<=0 or _amt>100000000 then raise exception 'Invalid amount.'; end if;
  if not exists(select 1 from public.players where id=_target) then raise exception 'Player not found.'; end if;
  perform public._rp_cd(me,'p2p_req',10);
  insert into public.p2p_requests(from_id,to_id,amount,note) values(me,_target,_amt,left(coalesce(_note,''),80));
  perform public._notify(_target,'Payment request',public._rp_pname(me)||' requests ₦'||_amt);
end $$;

create or replace function public.p2p_inbox() returns json language plpgsql security definer stable set search_path='' as $$
declare me uuid:=public._rp_me();
begin
  return json_build_object(
   'incoming', coalesce((select json_agg(json_build_object('id',r.id,'from',public._rp_pname(r.from_id),'amount',r.amount,'note',r.note) order by r.created_at desc)
      from public.p2p_requests r where r.to_id=me and r.status='pending'),'[]'::json),
   'outgoing', coalesce((select json_agg(json_build_object('id',r.id,'to',public._rp_pname(r.to_id),'amount',r.amount,'status',r.status) order by r.created_at desc)
      from (select * from public.p2p_requests where from_id=me order by created_at desc limit 10) r),'[]'::json));
end $$;

create or replace function public.p2p_respond(_id uuid,_accept boolean) returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me(); r public.p2p_requests; b bigint;
begin
  select * into r from public.p2p_requests where id=_id and to_id=me and status='pending' for update;
  if r.id is null then raise exception 'Request not found.'; end if;
  if not _accept then update public.p2p_requests set status='declined' where id=_id; return json_build_object('ok',true,'paid',false); end if;
  perform public._rp_free(me);
  select balance into b from public.players where id=me for update;
  if b<r.amount then raise exception 'Not enough money.'; end if;
  update public.players set balance=balance-r.amount where id=me;
  update public.players set balance=balance+r.amount where id=r.from_id;
  update public.p2p_requests set status='paid' where id=_id;
  perform public._notify(r.from_id,'Request paid',public._rp_pname(me)||' paid your ₦'||r.amount||' request.');
  return json_build_object('ok',true,'paid',true);
end $$;

-- BRAWLS (fists only) ---------------------------------------------------------
create or replace function public.duel_challenge(_target uuid,_stake bigint) returns void language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me(); b bigint;
begin
  perform public._rp_free(me);
  if _target=me then raise exception 'Pick someone else.'; end if;
  if _stake<0 or _stake>10000000 then raise exception 'Invalid stake.'; end if;
  if (select location_id from public.players where id=me) is distinct from (select location_id from public.players where id=_target) then
    raise exception 'You must be in the same place as your opponent.'; end if;
  select balance into b from public.players where id=me;
  if b<_stake then raise exception 'Not enough money for that stake.'; end if;
  perform public._rp_cd(me,'duel',30);
  insert into public.rp_duels(challenger,opponent,stake) values(me,_target,_stake);
  perform public._notify(_target,'Fist-fight challenge',public._rp_pname(me)||' challenges you to a fist fight for ₦'||_stake);
end $$;

create or replace function public.duel_inbox() returns json language plpgsql security definer stable set search_path='' as $$
declare me uuid:=public._rp_me();
begin
  return json_build_object(
   'incoming', coalesce((select json_agg(json_build_object('id',d.id,'from',public._rp_pname(d.challenger),'stake',d.stake) order by d.created_at desc)
      from public.rp_duels d where d.opponent=me and d.status='pending' and d.created_at>now()-interval '30 minutes'),'[]'::json),
   'recent', coalesce((select json_agg(json_build_object('id',d.id,'log',d.log,'won',d.winner=me) order by d.created_at desc)
      from (select * from public.rp_duels where (challenger=me or opponent=me) and status='done' order by created_at desc limit 5) d),'[]'::json));
end $$;

create or replace function public.duel_respond(_id uuid,_accept boolean) returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me(); d public.rp_duels; sc numeric; so numeric; w uuid; l uuid; bw bigint; bl bigint; lg text;
begin
  select * into d from public.rp_duels where id=_id and opponent=me and status='pending' for update;
  if d.id is null then raise exception 'Challenge not found.'; end if;
  if not _accept then update public.rp_duels set status='declined' where id=_id; return json_build_object('ok',true,'declined',true); end if;
  perform public._rp_free(me);
  perform public._rp_free(d.challenger);
  select balance into bl from public.players where id=me;
  select balance into bw from public.players where id=d.challenger;
  if bl<d.stake or bw<d.stake then raise exception 'Someone cannot cover the stake.'; end if;
  select p.health+p.energy/2+coalesce(p.skill_street,0)+random()*40 into sc from public.players p where p.id=d.challenger;
  select p.health+p.energy/2+coalesce(p.skill_street,0)+random()*40 into so from public.players p where p.id=me;
  w:=case when sc>=so then d.challenger else me end; l:=case when w=me then d.challenger else me end;
  update public.players set balance=balance-d.stake where id=l;
  update public.players set balance=balance+d.stake, clout_points=coalesce(clout_points,0)+3 where id=w;
  perform public._rp_hurt(w,5+floor(random()*10)::int);
  perform public._rp_hurt(l,15+floor(random()*20)::int);
  perform public._rp_wanted(d.challenger,1);
  lg:=public._rp_pname(w)||' beat '||public._rp_pname(l)||' in a fist fight'||case when d.stake>0 then ' (₦'||d.stake||')' else '' end;
  update public.rp_duels set status='done',winner=w,log=lg where id=_id;
  perform public._notify(d.challenger,'Fight result',lg);
  return json_build_object('ok',true,'winner',w,'won',w=me,'log',lg);
end $$;

-- CASINO ------------------------------------------------------------------
create or replace function public.casino_play(_game text,_bet bigint,_pick text) returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me(); b bigint; res text; mult numeric:=0; r numeric; pay bigint; a int; c int; d int; sy text[]:=array['🍒','🍋','🔔','⭐','7️⃣'];
begin
  perform public._rp_free(me);
  perform public._rp_need_at(me,'michael-casino','Casino');
  if _bet<1000 or _bet>2000000 then raise exception 'Bets run from ₦1,000 to ₦2,000,000.'; end if;
  perform public._rp_cd(me,'casino',2);
  select balance into b from public.players where id=me for update;
  if b<_bet then raise exception 'Not enough money.'; end if;
  update public.players set balance=balance-_bet where id=me;
  perform public._treasury_add(_bet);
  if _game='coin' then
    res:=case when random()<0.5 then 'heads' else 'tails' end;
    if _pick not in ('heads','tails') then raise exception 'Pick heads or tails.'; end if;
    if res=_pick then mult:=1.95; end if;
  elsif _game='dice' then
    d:=1+floor(random()*6)::int; res:=d::text;
    if _pick is null or _pick !~ '^[1-6]$' then raise exception 'Pick 1 to 6.'; end if;
    if d=_pick::int then mult:=5.5; end if;
  elsif _game='roulette' then
    r:=floor(random()*37); res:=case when r=0 then 'green' when r%2=1 then 'red' else 'black' end;
    if _pick not in ('red','black','green') then raise exception 'Pick red, black or green.'; end if;
    if res=_pick then mult:=case when res='green' then 14 else 1.95 end; end if;
  elsif _game='slots' then
    a:=1+floor(random()*5)::int; c:=1+floor(random()*5)::int; d:=1+floor(random()*5)::int;
    res:=sy[a]||sy[c]||sy[d];
    if a=c and c=d then mult:=case when a=5 then 20 when a=4 then 10 else 5 end;
    elsif a=c or c=d or a=d then mult:=1.4; end if;
  else raise exception 'Unknown game.'; end if;
  pay:=floor(_bet*mult);
  if pay>0 then update public.players set balance=balance+pay where id=me; update public.gov_treasury set balance=balance-least(balance,pay) where id=1; end if;
  return json_build_object('ok',true,'result',res,'won',pay>0,'payout',pay,'bet',_bet);
end $$;

-- STADIUM -----------------------------------------------------------------
create or replace function public._match_tick() returns void language plpgsql security definer set search_path='' as $$
declare m public.stadium_matches; ph numeric; pa numeric; pd numeric; r numeric; v_hg int; v_ag int; w text; t text[]:=array['Lagos Lions','Abuja Eagles','Kano Stars','Port Harcourt Pirates','Enugu Rangers','Ibadan Chiefs','Kaduna Kings','Benin Bronze'];
  s numeric[]:=array[80,78,65,70,72,60,58,55]; i int; j int;
begin
  for m in select * from public.stadium_matches where status='open' and kickoff<=now() for update skip locked loop
    ph:=1/m.odds_home; pd:=1/m.odds_draw; pa:=1/m.odds_away; r:=random()*(ph+pd+pa);
    if r<ph then w:='home'; v_hg:=1+floor(random()*3)::int; v_ag:=floor(random()*v_hg)::int;
    elsif r<ph+pd then w:='draw'; v_hg:=floor(random()*3)::int; v_ag:=v_hg;
    else w:='away'; v_ag:=1+floor(random()*3)::int; v_hg:=floor(random()*v_ag)::int; end if;
    update public.stadium_matches set status='done',hg=v_hg,ag=v_ag where id=m.id;
    with p as (update public.stadium_bets b set payout=case when b.pick=w then floor(b.stake*b.odds) else 0 end where b.match_id=m.id returning b.player_id,b.payout)
    update public.players pl set balance=pl.balance+x.s from (select player_id,sum(payout) s from p group by player_id) x where pl.id=x.player_id and x.s>0;
    perform public._notify(b.player_id,'Match result',m.home||' '||v_hg||' - '||v_ag||' '||m.away||case when b.payout>0 then ' — you won ₦'||b.payout else ' — bet lost' end)
      from public.stadium_bets b where b.match_id=m.id;
  end loop;
  if not exists(select 1 from public.stadium_matches where status='open') then
    i:=1+floor(random()*8)::int; j:=1+floor(random()*7)::int; if j>=i then j:=j+1; end if;
    ph:=s[i]*1.15/(s[i]*1.15+s[j]+40); pa:=s[j]/(s[i]*1.15+s[j]+40); pd:=1-ph-pa;
    insert into public.stadium_matches(home,away,odds_home,odds_draw,odds_away,kickoff)
    values(t[i],t[j],round(0.9/ph,2),round(0.9/pd,2),round(0.9/pa,2),now()+interval '4 minutes');
  end if;
end $$;

create or replace function public.stadium_overview() returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me();
begin
  perform public._match_tick();
  return json_build_object(
   'at_stadium', coalesce(public._rp_slug(me),'')='michael-stadium',
   'matches', coalesce((select json_agg(json_build_object('id',m.id,'home',m.home,'away',m.away,'oh',m.odds_home,'od',m.odds_draw,'oa',m.odds_away,
        'kickoff',m.kickoff,'status',m.status,'hg',m.hg,'ag',m.ag,'cheer_home',m.cheer_home,'cheer_away',m.cheer_away,
        'my_bet',(select json_build_object('pick',b.pick,'stake',b.stake,'payout',b.payout) from public.stadium_bets b where b.match_id=m.id and b.player_id=me limit 1))
        order by m.kickoff desc) from (select * from public.stadium_matches order by kickoff desc limit 6) m),'[]'::json),
   'pool', coalesce((select sum(stake) from public.stadium_bets b join public.stadium_matches m on m.id=b.match_id where m.status='open'),0));
end $$;

create or replace function public.stadium_bet(_match uuid,_pick text,_stake bigint) returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me(); m public.stadium_matches; o numeric;
begin
  perform public._rp_free(me);
  if _pick not in ('home','draw','away') then raise exception 'Pick home, draw or away.'; end if;
  if _stake<1000 or _stake>5000000 then raise exception 'Stake ₦1,000 to ₦5,000,000.'; end if;
  select * into m from public.stadium_matches where id=_match for update;
  if m.id is null or m.status<>'open' or m.kickoff<=now() then raise exception 'Betting is closed for this match.'; end if;
  if exists(select 1 from public.stadium_bets where match_id=_match and player_id=me) then raise exception 'You already bet on this match.'; end if;
  o:=case _pick when 'home' then m.odds_home when 'draw' then m.odds_draw else m.odds_away end;
  perform public._rp_pay_treasury(me,_stake,'stadium_bet');
  insert into public.stadium_bets(match_id,player_id,pick,stake,odds) values(_match,me,_pick,_stake,o);
  return json_build_object('ok',true,'odds',o);
end $$;

create or replace function public.stadium_cheer(_match uuid,_team text) returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me();
begin
  perform public._rp_free(me);
  perform public._rp_need_at(me,'michael-stadium','Stadium');
  perform public._rp_cd(me,'cheer',15);
  if _team='home' then update public.stadium_matches set cheer_home=cheer_home+1 where id=_match and status='open';
  elsif _team='away' then update public.stadium_matches set cheer_away=cheer_away+1 where id=_match and status='open';
  else raise exception 'Pick a side.'; end if;
  update public.players set clout_points=coalesce(clout_points,0)+1, energy=greatest(0,energy-2) where id=me;
  return json_build_object('ok',true);
end $$;

-- LEADERBOARD -----------------------------------------------------------------
create or replace function public.rp_leaderboard() returns json language plpgsql security definer stable set search_path='' as $$
begin
  perform public._rp_me();
  return json_build_object(
   'rich', coalesce((select json_agg(json_build_object('name',n,'v',v)) from (select coalesce(display_name,username) n,balance v from public.players where coalesce(is_admin,false)=false order by balance desc limit 10) x),'[]'::json),
   'clout', coalesce((select json_agg(json_build_object('name',n,'v',v)) from (select coalesce(display_name,username) n,coalesce(clout_points,0) v from public.players where coalesce(is_admin,false)=false order by clout_points desc nulls last limit 10) x),'[]'::json),
   'wanted', coalesce((select json_agg(json_build_object('name',n,'v',v)) from (select coalesce(display_name,username) n,wanted_level v from public.players where coalesce(wanted_level,0)>0 order by wanted_level desc limit 10) x),'[]'::json));
end $$;

do $$ declare f text; begin
 foreach f in array array['love_overview()','love_request(uuid,text)','love_respond(uuid,boolean)','love_activity(text)','love_end()','p2p_send(uuid,bigint,text)','p2p_request(uuid,bigint,text)','p2p_inbox()','p2p_respond(uuid,boolean)','duel_challenge(uuid,bigint)','duel_inbox()','duel_respond(uuid,boolean)','casino_play(text,bigint,text)','stadium_overview()','stadium_bet(uuid,text,bigint)','stadium_cheer(uuid,text)','rp_leaderboard()'] loop
  execute format('revoke all on function public.%s from public, anon',f);
  execute format('grant execute on function public.%s to authenticated',f);
 end loop;
 revoke all on function public._match_tick() from public, anon, authenticated;
end $$;
