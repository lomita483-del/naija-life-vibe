-- Contacts messenger: SIM registration at Government House, numbers, @username / number search, WhatsApp-style chats.
create table if not exists public.dm_sim (player_id uuid primary key references public.players(id) on delete cascade, number text not null unique, registered_at timestamptz not null default now());
create table if not exists public.dm_prefs (player_id uuid primary key references public.players(id) on delete cascade, share_location boolean not null default true, read_receipts boolean not null default true, show_last_seen boolean not null default true, show_online boolean not null default true);
create table if not exists public.dm_contacts (owner uuid not null references public.players(id) on delete cascade, contact uuid not null references public.players(id) on delete cascade, created_at timestamptz not null default now(), primary key (owner, contact));
create table if not exists public.dm_msgs (
  id uuid primary key default gen_random_uuid(), sender uuid not null references public.players(id) on delete cascade, receiver uuid not null references public.players(id) on delete cascade,
  kind text not null check (kind in ('text','voice','money')), body text not null default '', amount bigint, reply_to uuid references public.dm_msgs(id) on delete set null,
  created_at timestamptz not null default now(), seen_at timestamptz, read_at timestamptz);
create index if not exists dm_msgs_pair on public.dm_msgs (sender, receiver, created_at desc);
create index if not exists dm_msgs_rcv on public.dm_msgs (receiver, seen_at);
alter table public.dm_sim enable row level security; alter table public.dm_prefs enable row level security; alter table public.dm_contacts enable row level security; alter table public.dm_msgs enable row level security;

create or replace function public._dm_num(_pid uuid) returns text language sql security definer stable set search_path='' as $$ select number from public.dm_sim where player_id=_pid $$;
create or replace function public._dm_need_sim(_pid uuid) returns void language plpgsql security definer set search_path='' as $$
begin if public._dm_num(_pid) is null then raise exception 'Register a SIM card at Government House first.'; end if; end $$;
create or replace function public._dm_online(_pid uuid) returns boolean language sql security definer stable set search_path='' as $$
  select coalesce((select online and last_seen_at>now()-interval '100 seconds' from public.player_presence where player_id=_pid order by last_seen_at desc limit 1),false) $$;

create or replace function public.dm_me() returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me(); pr public.dm_prefs;
begin
  insert into public.dm_prefs(player_id) values(me) on conflict do nothing;
  select * into pr from public.dm_prefs where player_id=me;
  return json_build_object('number',public._dm_num(me),'share_location',pr.share_location,'read_receipts',pr.read_receipts,'show_last_seen',pr.show_last_seen,'show_online',pr.show_online,
    'sim_fee',1500,'at_gov',coalesce(public._rp_slug(me),'')='michael-government',
    'unread',(select count(*) from public.dm_msgs where receiver=me and seen_at is null),
    'balance',(select balance from public.players where id=me));
end $$;

create or replace function public.dm_sim_register() returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me(); n text; tries int:=0; fee bigint:=1500; ok int;
begin
  perform public._rp_free(me);
  if public._dm_num(me) is not null then return json_build_object('ok',false,'message','You already have a SIM: '||public._dm_num(me)); end if;
  perform public._rp_need_at(me,'michael-government','Government House');
  update public.players set balance=balance-fee where id=me and balance>=fee;
  get diagnostics ok = row_count;
  if ok=0 then return json_build_object('ok',false,'message','You need ₦1,500 to register a SIM.'); end if;
  perform public._treasury_add(fee);
  loop
    n:=(array['0803','0805','0807','0809','0810','0813','0816','0903'])[1+floor(random()*8)::int]||lpad(floor(random()*10000000)::int::text,7,'0');
    begin insert into public.dm_sim(player_id,number) values(me,n); exit;
    exception when unique_violation then tries:=tries+1; if tries>30 then raise exception 'Could not allocate a number, try again.'; end if; end;
  end loop;
  insert into public.dm_prefs(player_id) values(me) on conflict do nothing;
  return json_build_object('ok',true,'message','SIM registered. Your number is '||n||'.','number',n);
end $$;

create or replace function public.dm_find(_q text) returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me(); q text:=btrim(coalesce(_q,'')); r record;
begin
  perform public._dm_need_sim(me);
  if q='' then return json_build_object('ok',false,'message','Type a number or @username.'); end if;
  if left(q,1)='@' then select p.id,p.username,p.display_name,s.number into r from public.players p left join public.dm_sim s on s.player_id=p.id where lower(p.username)=lower(substr(q,2)) limit 1;
  else select p.id,p.username,p.display_name,s.number into r from public.dm_sim s join public.players p on p.id=s.player_id where s.number=regexp_replace(q,'[^0-9]','','g') limit 1; end if;
  if r.id is null then return json_build_object('ok',false,'message','No player found.'); end if;
  if r.id=me then return json_build_object('ok',false,'message','That is you.'); end if;
  if r.number is null then return json_build_object('ok',false,'message',coalesce(r.display_name,r.username)||' has not registered a SIM yet.'); end if;
  return json_build_object('ok',true,'id',r.id,'name',coalesce(r.display_name,r.username),'username',r.username,'number',r.number,'added',exists(select 1 from public.dm_contacts where owner=me and contact=r.id));
end $$;

create or replace function public.dm_add(_pid uuid) returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me();
begin
  perform public._dm_need_sim(me);
  if _pid=me or public._dm_num(_pid) is null then return json_build_object('ok',false,'message','That player cannot be added.'); end if;
  insert into public.dm_contacts(owner,contact) values(me,_pid) on conflict do nothing;
  return json_build_object('ok',true,'message','Contact added.');
end $$;

create or replace function public.dm_remove(_pid uuid) returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me();
begin delete from public.dm_contacts where owner=me and contact=_pid; return json_build_object('ok',true); end $$;

create or replace function public.dm_list() returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me();
begin
  perform public._dm_need_sim(me);
  return coalesce((select json_agg(x order by x.last_at desc nulls last) from (
    select p.id,coalesce(p.display_name,p.username) as name,p.username,public._dm_num(p.id) as number,
      (pr.show_online and public._dm_online(p.id)) as online,
      case when pr.show_last_seen then (select max(last_seen_at) from public.player_presence where player_id=p.id) end as last_seen,
      case when pr.share_location and public._dm_online(p.id) then (select l.name from public.player_presence pp join public.locations l on l.id=pp.location_id where pp.player_id=p.id order by pp.last_seen_at desc limit 1) end as location,
      (select m.kind||':'||left(m.body,60) from public.dm_msgs m where (m.sender=me and m.receiver=p.id) or (m.sender=p.id and m.receiver=me) order by m.created_at desc limit 1) as last_msg,
      (select max(m.created_at) from public.dm_msgs m where (m.sender=me and m.receiver=p.id) or (m.sender=p.id and m.receiver=me)) as last_at,
      (select count(*) from public.dm_msgs m where m.sender=p.id and m.receiver=me and m.seen_at is null) as unread
    from (select contact as cid from public.dm_contacts where owner=me
          union select sender from public.dm_msgs where receiver=me) c
    join public.players p on p.id=c.cid
    left join public.dm_prefs pr on pr.player_id=p.id
    where public._dm_num(p.id) is not null) x),'[]'::json);
end $$;

create or replace function public.dm_thread(_with uuid,_limit int default 80) returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me(); myrr boolean;
begin
  perform public._dm_need_sim(me);
  select coalesce((select read_receipts from public.dm_prefs where player_id=me),true) into myrr;
  update public.dm_msgs set seen_at=now(), read_at=case when myrr then now() else read_at end where sender=_with and receiver=me and seen_at is null;
  return coalesce((select json_agg(t order by t.created_at) from (
    select m.id,(m.sender=me) as mine,m.kind,m.body,m.amount,m.reply_to,m.created_at,
      case when m.sender=me and m.read_at is not null then 'read' when m.sender=me and m.seen_at is not null then 'delivered' when m.sender=me then 'sent' end as status,
      (select left(r.kind||':'||r.body,70) from public.dm_msgs r where r.id=m.reply_to) as reply_text
    from public.dm_msgs m where (m.sender=me and m.receiver=_with) or (m.sender=_with and m.receiver=me)
    order by m.created_at desc limit greatest(1,least(_limit,200))) t),'[]'::json);
end $$;

create or replace function public.dm_send(_to uuid,_kind text,_body text,_reply uuid default null,_amount bigint default null) returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me(); mid uuid; b text:=coalesce(_body,''); ok int;
begin
  perform public._rp_free(me); perform public._dm_need_sim(me);
  if _to=me or public._dm_num(_to) is null then return json_build_object('ok',false,'message','That player has no registered SIM.'); end if;
  if _kind not in ('text','voice','money') then raise exception 'Bad message type.'; end if;
  if _kind='text' and (length(btrim(b))=0 or length(b)>1000) then return json_build_object('ok',false,'message','Message must be 1-1000 characters.'); end if;
  if _kind='voice' and (length(b)<100 or length(b)>400000) then return json_build_object('ok',false,'message','Voice note is empty or too long.'); end if;
  if _kind='money' then
    if _amount is null or _amount<1 or _amount>10000000 then return json_build_object('ok',false,'message','Enter an amount between ₦1 and ₦10,000,000.'); end if;
    perform public._rp_cd(me,'dm_money',2);
    update public.players set balance=balance-_amount where id=me and balance>=_amount;
    get diagnostics ok = row_count;
    if ok=0 then return json_build_object('ok',false,'message','Not enough balance.'); end if;
    perform public._rp_credit(_to,_amount);
    b:=left(b,200);
  end if;
  if _reply is not null and not exists(select 1 from public.dm_msgs where id=_reply and ((sender=me and receiver=_to) or (sender=_to and receiver=me))) then _reply:=null; end if;
  insert into public.dm_msgs(sender,receiver,kind,body,amount,reply_to) values(me,_to,_kind,b,case when _kind='money' then _amount end,_reply) returning dm_msgs.id into mid;
  insert into public.dm_contacts(owner,contact) values(me,_to) on conflict do nothing;
  return json_build_object('ok',true,'id',mid);
end $$;

create or replace function public.dm_prefs_set(_share_location boolean,_read_receipts boolean,_show_last_seen boolean,_show_online boolean) returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me();
begin
  insert into public.dm_prefs(player_id,share_location,read_receipts,show_last_seen,show_online) values(me,_share_location,_read_receipts,_show_last_seen,_show_online)
  on conflict (player_id) do update set share_location=excluded.share_location,read_receipts=excluded.read_receipts,show_last_seen=excluded.show_last_seen,show_online=excluded.show_online;
  return json_build_object('ok',true);
end $$;

revoke all on function public.dm_me(),public.dm_sim_register(),public.dm_find(text),public.dm_add(uuid),public.dm_remove(uuid),public.dm_list(),public.dm_thread(uuid,int),public.dm_send(uuid,text,text,uuid,bigint),public.dm_prefs_set(boolean,boolean,boolean,boolean) from public,anon;
grant execute on function public.dm_me(),public.dm_sim_register(),public.dm_find(text),public.dm_add(uuid),public.dm_remove(uuid),public.dm_list(),public.dm_thread(uuid,int),public.dm_send(uuid,text,text,uuid,bigint),public.dm_prefs_set(boolean,boolean,boolean,boolean) to authenticated;
