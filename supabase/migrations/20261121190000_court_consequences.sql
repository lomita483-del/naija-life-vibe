-- Court <-> police / prison / government integration
alter table public.rp_cases add column if not exists appeal_state text, add column if not exists appeal_reason text, add column if not exists appealed_at timestamptz;

-- notify helper
create or replace function public._court_note(_pid uuid,_title text,_body text) returns void language sql security definer set search_path='' as $$
  insert into public.rp_notify(player_id,title,body) select _pid,_title,left(_body,300) where _pid is not null $$;

-- every case change tells the people involved
create or replace function public._court_case_notify() returns trigger language plpgsql security definer set search_path='' as $$
begin
  if tg_op='INSERT' then
    if new.kind='arrest' then
      perform public._court_note(new.defendant,'You were arrested','Case '||coalesce(new.case_no,'')||': '||new.title||'. Jail '||coalesce(new.jail_minutes,0)||' min. Pay bail or await your hearing at the High Court.');
    end if;
    return new;
  end if;
  if new.court_state is distinct from old.court_state then
    if new.court_state='scheduled' then
      perform public._court_note(new.defendant,'Court summons','Case '||coalesce(new.case_no,'')||' is set for hearing. Attend the High Court.');
      perform public._court_note(new.plaintiff,'Hearing scheduled','Case '||coalesce(new.case_no,'')||' has a hearing date.');
      perform public._court_note(new.officer,'Hearing scheduled','Your case '||coalesce(new.case_no,'')||' is set for hearing.');
    elsif new.court_state='judged' then
      perform public._court_note(new.defendant,'Judgment delivered','Case '||coalesce(new.case_no,'')||': '||coalesce(new.verdict,''));
      perform public._court_note(new.plaintiff,'Judgment delivered','Case '||coalesce(new.case_no,'')||': '||coalesce(new.verdict,''));
      perform public._court_note(new.officer,'Judgment delivered','Case '||coalesce(new.case_no,'')||': '||coalesce(new.verdict,''));
    end if;
  end if;
  if new.appeal_state is distinct from old.appeal_state and new.appeal_state is not null then
    perform public._court_note(new.defendant,'Appeal '||new.appeal_state,'Case '||coalesce(new.case_no,'')||' appeal: '||new.appeal_state);
    perform public._court_note(new.officer,'Appeal '||new.appeal_state,'Case '||coalesce(new.case_no,'')||' appeal: '||new.appeal_state);
  end if;
  return new;
end $$;
drop trigger if exists trg_court_case_notify on public.rp_cases;
create trigger trg_court_case_notify after insert or update on public.rp_cases for each row execute function public._court_case_notify();

-- police arrests now enter the High Court docket
create or replace function public.police_arrest(_target uuid,_minutes integer,_reason text) returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me(); rk int:=public._role_of(me,'police'); w int; mins int; fine bigint;
begin
  perform public._rp_free(me);
  if rk<0 then raise exception 'Only police officers can arrest.'; end if;
  if _target=me then raise exception 'Not yourself.'; end if;
  if (select location_id from public.players where id=me) is distinct from (select location_id from public.players where id=_target) then raise exception 'The suspect is not here with you.'; end if;
  select coalesce(wanted_level,0) into w from public.players where id=_target;
  if w<=0 then raise exception 'That person is not wanted. File a report first or wait for evidence.'; end if;
  perform public._rp_cd(me,'arrest',60);
  mins:=least(greatest(_minutes,3),10+rk*10,40);
  fine:=round(w*30000*public._rp_policy('fine_multiplier',100)/100.0);
  update public.players set jail_until=now()+make_interval(mins=>mins), wanted_level=0 where id=_target;
  insert into public.rp_cases(defendant,officer,kind,title,description,category,fine,jail_minutes,status,court_state)
    values(_target,me,'arrest',left(coalesce(_reason,'Arrested on suspicion'),120),left(coalesce(_reason,''),600),'criminal',fine,mins,'open','filed');
  perform public._rp_credit(me,5000); perform public._rp_points(me,10);
  return json_build_object('ok',true,'jail_minutes',mins,'case_fine',fine);
end $$;

-- appeals: convicted defendant files within 24h, a judge decides
create or replace function public.court_appeal_file(_id uuid,_reason text) returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me(); c record;
begin
  select * into c from public.rp_cases where id=_id for update;
  if not found then raise exception 'Case not found.'; end if;
  if c.defendant<>me and c.lawyer is distinct from me then raise exception 'Only the defendant or their lawyer can appeal.'; end if;
  if c.status<>'convicted' or c.court_state<>'judged' then raise exception 'Only a delivered conviction can be appealed.'; end if;
  if c.appeal_state is not null then raise exception 'This case was already appealed.'; end if;
  if c.ruled_at < now()-interval '24 hours' then raise exception 'The 24 hour appeal window has closed.'; end if;
  update public.rp_cases set appeal_state='pending',appeal_reason=left(coalesce(_reason,''),400),appealed_at=now() where id=_id;
  perform public._court_log(_id,me,'appeal',coalesce(_reason,'Appeal filed'));
  return json_build_object('ok',true);
end $$;

create or replace function public.court_appeal_decide(_id uuid,_overturn boolean,_text text) returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me(); a json:=public.court_access(); c record;
begin
  if not (a->>'judge')::boolean then raise exception 'Only judges can decide appeals.'; end if;
  select * into c from public.rp_cases where id=_id for update;
  if not found or c.appeal_state<>'pending' then raise exception 'No pending appeal on that case.'; end if;
  if c.judge=me and not (a->>'chief')::boolean then raise exception 'A different judge must hear the appeal.'; end if;
  if _overturn then
    if coalesce(c.fine,0)>0 then
      perform public._rp_credit(c.defendant,c.fine);
      begin perform public._treasury_add(-c.fine); exception when others then null; end;
    end if;
    update public.players set jail_until=null where id=c.defendant;
    update public.rp_cases set appeal_state='overturned',status='dismissed',verdict='Conviction overturned on appeal' where id=_id;
  else
    update public.rp_cases set appeal_state='dismissed' where id=_id;
  end if;
  perform public._court_log(_id,me,'appeal_ruling',coalesce(nullif(trim(_text),''),case when _overturn then 'Overturned' else 'Appeal dismissed' end));
  return json_build_object('ok',true);
end $$;

-- bail can also be posted for someone else is not allowed; but jail released by court dismissal already handled.
grant execute on function public.court_appeal_file(uuid,text), public.court_appeal_decide(uuid,boolean,text) to authenticated;
