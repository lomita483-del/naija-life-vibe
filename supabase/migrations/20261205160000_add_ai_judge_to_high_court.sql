-- AI Judge NPC for the OASIS CITY High Court.
-- Deterministic game rules only; no LLM or external AI service is used.
create or replace function public._rp_apply_verdict(_id uuid,_verdict text,_fine bigint,_jail integer,_judge uuid)
returns void language plpgsql security definer set search_path='' as $$
declare c record; paid bigint; v_station uuid;
begin
  select * into c from public.rp_cases where id=_id for update;
  if _verdict='dismiss' then
    update public.rp_cases set status='dismissed',verdict='Case dismissed',judge=_judge,ruled_at=now() where id=_id;
    update public.players set jail_until=null where id=c.defendant;
    return;
  end if;
  paid:=least(_fine,(select balance from public.players where id=c.defendant));
  if paid>0 then perform public._rp_pay_treasury(c.defendant,paid,'court_fine'); end if;
  if _jail>0 then
    select id into v_station from public.locations where slug='michael-police-station' limit 1;
    if v_station is null then raise exception 'Police Station location is missing.'; end if;
    update public.players set jail_return_location_id=coalesce(jail_return_location_id,location_id),
      location_id=v_station,jail_until=now()+make_interval(mins=>_jail)
      where id=c.defendant;
  else
    update public.players set jail_until=null where id=c.defendant;
  end if;
  update public.rp_cases set status='convicted',fine=_fine,jail_minutes=_jail,
    verdict='Convicted: fine ₦'||_fine||', '||_jail||' min',judge=_judge,ruled_at=now() where id=_id;
end $$;

create or replace function public.court_ai_judge(_id uuid)
returns json language plpgsql security definer set search_path='' as $$
declare
  me uuid:=public._rp_me(); a json:=public.court_access(); c public.rp_cases%rowtype;
  ev_count int:=0; plaintiff_ev int:=0; defence_ev int:=0; response_count int:=0;
  witness_count int:=0; is_civil boolean; verdict text; fine_amt bigint:=0;
  jail_mins int:=0; damages bigint:=0; reasons text;
  plaintiff_name text; defendant_name text;
begin
  perform public._rp_need_at(me,'michael-high-court','High Court');
  select * into c from public.rp_cases where id=_id for update;
  if not found then raise exception 'Case not found.'; end if;
  if c.court_state='judged' then raise exception 'This case already has a judgment.'; end if;
  if c.court_state<>'closed_hearing' then raise exception 'The hearing must be closed before the AI Judge can decide.'; end if;
  if c.hearing_at is null or c.hearing_at>now() then raise exception 'The scheduled hearing time has not arrived.'; end if;
  if not ((a->>'judge')::boolean or (a->>'staff')::boolean or me=c.defendant or me=c.plaintiff or me=c.officer or me=c.prosecutor or me=c.lawyer) then
    raise exception 'Only a party or court official can request an AI judgment.';
  end if;
  if c.appeal_state='pending' then raise exception 'This case has a pending appeal.'; end if;
  ev_count:=jsonb_array_length(coalesce(c.evidence,'[]'::jsonb));
  plaintiff_name:=public._rp_pname(coalesce(c.plaintiff,c.officer,c.prosecutor));
  defendant_name:=public._rp_pname(c.defendant);
  select count(*) into plaintiff_ev from jsonb_array_elements(coalesce(c.evidence,'[]'::jsonb)) e
   where lower(coalesce(e->>'by','')) in (lower(coalesce(public._rp_pname(c.plaintiff),'~')),lower(coalesce(public._rp_pname(c.officer),'~')),lower(coalesce(public._rp_pname(c.prosecutor),'~')));
  select count(*) into defence_ev from jsonb_array_elements(coalesce(c.evidence,'[]'::jsonb)) e
   where lower(coalesce(e->>'by','')) in (lower(coalesce(public._rp_pname(c.defendant),'~')),lower(coalesce(public._rp_pname(c.lawyer),'~')));
  select count(*) into response_count from jsonb_array_elements(coalesce(c.proceedings,'[]'::jsonb)) p
   where lower(coalesce(p->>'by',''))=lower(coalesce(defendant_name,'~')) and coalesce(p->>'act','') in ('respond','argue','represent','testify','answer');
  witness_count:=coalesce(array_length(c.witnesses,1),0);
  is_civil:=c.category in ('civil','property','contract','government') or c.kind='civil';
  if ev_count=0 then raise exception 'AI Judge paused: no evidence has been submitted. The case remains open for evidence.'; end if;
  if is_civil then
    if plaintiff_ev>defence_ev then
      verdict:='plaintiff';
      damages:=least(200000::bigint,greatest(0,coalesce((select balance from public.players where id=c.defendant),0)));
      reasons:='AI Judge decision: the plaintiff submitted more recorded evidence ('||plaintiff_ev||') than the defence ('||defence_ev||'). Judgment is based only on recorded game evidence, not independent verification.';
    else
      verdict:='defendant';
      reasons:='AI Judge decision: the plaintiff did not establish a stronger recorded evidential case than the defence. The defendant receives the benefit of the doubt. Claims are not independently verified.';
    end if;
    if verdict='plaintiff' then
      if damages>0 then update public.players set balance=balance-damages where id=c.defendant; perform public._rp_credit(c.plaintiff,damages); end if;
      update public.rp_cases set status='convicted',fine=damages,jail_minutes=0,verdict='AI Judge: judgment for plaintiff',judge=null,ruled_at=now() where id=_id;
    else
      update public.rp_cases set status='dismissed',verdict='AI Judge: judgment for defendant',judge=null,ruled_at=now() where id=_id;
    end if;
  else
    if plaintiff_ev>=2 and (response_count>0 or now()>=c.hearing_at+interval '5 minutes') then
      verdict:='convict'; fine_amt:=least(100000::bigint,plaintiff_ev*10000); jail_mins:=least(20,greatest(5,(plaintiff_ev-1)*5));
      reasons:='AI Judge decision: the prosecution side submitted '||plaintiff_ev||' recorded evidence entries. The defendant had an opportunity to respond or the five-minute response period elapsed. The in-game evidence threshold was met; authenticity is not independently verified.';
      perform public._rp_apply_verdict(_id,'convict',fine_amt,jail_mins,me);
      update public.rp_cases set judge=null,verdict='AI Judge: conviction entered' where id=_id;
    else
      verdict:='dismiss';
      reasons:='AI Judge decision: the recorded prosecution evidence did not meet the minimum threshold for conviction, or the defendant response period was not satisfied. The defendant receives the benefit of the doubt.';
      perform public._rp_apply_verdict(_id,'dismiss',0,0,me);
      update public.rp_cases set judge=null,verdict='AI Judge: case dismissed' where id=_id;
    end if;
  end if;
  update public.rp_cases set court_state='judged',judgment=left(reasons,400),ruled_at=now() where id=_id;
  perform public._court_log(_id,me,'ai_judgment',reasons);
  return json_build_object('ok',true,'judge','AI Judge','verdict',verdict,'fine',fine_amt,'jail_minutes',jail_mins,'damages',damages,'evidence_count',ev_count,'prosecution_evidence',plaintiff_ev,'defence_evidence',defence_ev,'witnesses',witness_count,'reasons',reasons);
end $$;
revoke all on function public.court_ai_judge(uuid) from public,anon;
grant execute on function public.court_ai_judge(uuid) to authenticated;
