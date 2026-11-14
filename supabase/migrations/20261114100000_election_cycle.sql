-- Fixed election calendar: every elected office opens candidate registration for 3 days, then voting for 2 days,
-- starting 5 days before the current term ends (immediately if the office is vacant). Terms last 14 days.
update public.gov_offices set term_days=14;

create or replace function public._election_auto() returns void language plpgsql security definer set search_path='' as $f$
declare o record; nxt timestamptz;
begin
  if not pg_try_advisory_xact_lock(727001) then return; end if;
  for o in select code,title from public.gov_offices where elected loop
    if exists(select 1 from public.civic_elections where office=o.code and status in ('registration','voting')) then continue; end if;
    if exists(select 1 from public.civic_elections where office=o.code and created_at>now()-interval '5 days') then continue; end if;
    select min(until) into nxt from public.gov_holders where office=o.code and (until is null or until>now());
    if nxt is null and exists(select 1 from public.gov_holders where office=o.code and (until is null or until>now())) then continue; end if;
    if nxt is not null and nxt>now()+interval '5 days' then continue; end if;
    insert into public.civic_elections(office,status,reg_ends,vote_ends) values(o.code,'registration',now()+interval '3 days',now()+interval '5 days');
    perform public._announce(null,'Election opened: '||o.title,'Candidate registration is open for 3 days, then voting runs for 2 days. Winners serve 14 days.');
  end loop;
end $f$;

create or replace function public._election_tick() returns void language plpgsql security definer set search_path='' as $function$
declare e record; o record; w record; k int; names text;
begin
  perform public._election_auto();
  for e in select * from public.civic_elections where status='registration' and reg_ends<=now() loop
    if not exists(select 1 from public.election_candidates where election_id=e.id) then
      update public.civic_elections set status='closed',closed_at=now(),result='No candidate registered. Election cancelled.' where id=e.id;
    else update public.civic_elections set status='voting' where id=e.id; end if;
  end loop;
  for e in select * from public.civic_elections where status='voting' and vote_ends<=now() for update loop
    select * into o from public.gov_offices where code=e.office;
    names:=''; k:=0;
    if o.seats=1 then update public.gov_holders set until=now() where office=e.office and (until is null or until>now()); end if;
    for w in select * from public.election_candidates where election_id=e.id and votes>0 order by votes desc, id limit o.seats loop
      insert into public.gov_holders(office,player_id,party_id,until,source) values(e.office,w.player_id,w.party_id,now()+make_interval(days=>o.term_days),'elected');
      names:=names||case when names='' then '' else ', ' end||public._rp_pname(w.player_id)||' ('||w.votes||' votes)';
      k:=k+1;
    end loop;
    update public.civic_elections set status='closed',closed_at=now(),result=case when k=0 then 'No votes were cast. Office stays vacant.' else 'Winner: '||names end where id=e.id;
    perform public._announce(null,'INEC declares '||o.title||' result',case when k=0 then 'No votes were cast.' else 'Winner: '||names end);
  end loop;
end $function$;

create or replace function public.election_schedule() returns json language plpgsql security definer set search_path='' as $f$
begin
  perform public._election_tick();
  return json_build_object('reg_days',3,'vote_days',2,'term_days',14,'lead_days',5,
   'offices',coalesce((select json_agg(x order by x->>'rank') from (
     select json_build_object('office',o.code,'title',o.title,'rank',lpad(o.rank::text,3,'0'),'seats',o.seats,
       'fee',case o.code when 'president' then 2000000 when 'mayor' then 1000000 else 500000 end,
       'holders',coalesce((select json_agg(json_build_object('name',public._rp_pname(h.player_id),'until',h.until)) from public.gov_holders h where h.office=o.code and (h.until is null or h.until>now())),'[]'::json),
       'election',(select json_build_object('id',e.id,'status',e.status,'reg_ends',e.reg_ends,'vote_ends',e.vote_ends) from public.civic_elections e where e.office=o.code and e.status in ('registration','voting') limit 1),
       'next_open',case when exists(select 1 from public.civic_elections e where e.office=o.code and e.status in ('registration','voting')) then null
         else greatest(now(),coalesce((select max(created_at)+interval '5 days' from public.civic_elections e where e.office=o.code),now()),
              coalesce((select min(h.until)-interval '5 days' from public.gov_holders h where h.office=o.code and (h.until is null or h.until>now())),now())) end) x
     from public.gov_offices o where o.elected) s),'[]'::json));
end $f$;
revoke all on function public._election_auto(), public.election_schedule() from public, anon;
grant execute on function public.election_schedule() to authenticated;
