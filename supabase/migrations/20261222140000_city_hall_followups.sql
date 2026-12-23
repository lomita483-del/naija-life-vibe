-- City Hall follow-ups: decision notifications, fines payable at City Hall, Mayor's-office access (audience requests), live-event attendance at City Hall.
insert into public.hall_services(code,name,category,descr,fee,needs_citizen,hint,sort) values
 ('mayor_audience','Audience with the Mayor','Appointments','Request a meeting in the Mayor''s Executive Office. If approved you may enter the office for the next 6 hours.',10000,true,'Who you are and what you want to discuss with the Mayor.',5)
on conflict (code) do update set name=excluded.name,category=excluded.category,descr=excluded.descr,fee=excluded.fee,needs_citizen=excluded.needs_citizen,hint=excluded.hint,sort=excluded.sort;

-- same decision logic as before, now also notifying the applicant (Updates app)
create or replace function public.hall_decide(_id uuid, _approve boolean, _reply text) returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me(); r record; sv record; dref text; body text; rep text:=left(trim(coalesce(_reply,'')),300);
begin
  if not public._hall_staff(me) then raise exception 'Only City Hall staff can decide requests.'; end if;
  select * into r from public.hall_requests where id=_id and status='pending' for update;
  if not found then raise exception 'That request was already decided.'; end if;
  if r.player_id=me then raise exception 'You cannot decide your own request.'; end if;
  select * into sv from public.hall_services where code=r.service;
  if _approve then
    if rep='' then rep:='Approved.'; end if;
    update public.hall_requests set status='approved',reply=rep,decided_by=me,decided_at=now() where id=_id;
    if r.service not in ('complaint','mayor_audience') then
      dref:='DOC-CH-'||substr(r.ref,4);
      body:=sv.name||' for '||public._rp_pname(r.player_id)||' (request '||r.ref||'). Details: '||r.details||'. Approved by '||public._rp_pname(me)||'. '||rep;
      insert into public.gov_documents(ref,kind,title,body,issued_by,recipient,is_public,signature) values(dref,'certificate',sv.name,body,me,r.player_id,false,md5(dref||':'||me::text||':'||body));
    end if;
    perform public._notify(r.player_id,'City Hall: '||sv.name||' approved',case when r.service='mayor_audience' then 'Your audience is approved. You may enter the Mayor''s office for the next 6 hours. '||rep when r.service='complaint' then 'Your complaint was answered: '||rep else 'Request '||r.ref||' approved. Collect your document at City Hall (Documents). '||rep end);
  else
    if rep='' then raise exception 'Give a reason for rejecting.'; end if;
    update public.hall_requests set status='rejected',reply=rep,decided_by=me,decided_at=now() where id=_id;
    if r.fee>0 then update public.players set balance=balance+r.fee where id=r.player_id; perform public._treasury_add(-r.fee); end if;
    perform public._notify(r.player_id,'City Hall: '||sv.name||' declined','Request '||r.ref||' was declined'||case when r.fee>0 then ' and ₦'||r.fee||' refunded' else '' end||'. Reason: '||rep);
  end if;
  return json_build_object('ok',true,'message',case when _approve then 'Approved. The applicant was notified.' else 'Rejected, fee refunded and the applicant notified.' end);
end $$;

-- Mayor's-office access: City Hall staff, or an approved audience granted in the last 6 hours
create or replace function public.hall_my_zones() returns json language plpgsql stable security definer set search_path='' as $$
declare me uuid:=public._rp_me(); z text[]:='{}'::text[];
begin
  if public._hall_staff(me) or exists(select 1 from public.hall_requests where player_id=me and service='mayor_audience' and status='approved' and decided_at>now()-interval '6 hours') then z:=array_append(z,'mayor'); end if;
  return json_build_object('zones',to_json(z));
end $$;

-- fines: list + pay at City Hall (uses the existing pay_legal_fine, then credits the city treasury)
create or replace function public.hall_fines() returns json language plpgsql stable security definer set search_path='' as $$
declare me uuid:=public._rp_me();
begin
  return coalesce((select json_agg(x order by x.created_at desc) from (select id,current_fine fine,created_at,status from public.legal_cases where player_id=me and status='open' and current_fine>0 order by created_at desc limit 20) x),'[]'::json);
end $$;
create or replace function public.hall_pay_fine(_id uuid) returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me(); amt bigint;
begin
  perform public._rp_need_at(me,'michael-city-hall','City Hall');
  select current_fine into amt from public.legal_cases where id=_id and player_id=me and status='open';
  if amt is null or amt<=0 then raise exception 'That fine cannot be paid here.'; end if;
  perform public.pay_legal_fine(_id);
  perform public._treasury_add(amt);
  return json_build_object('ok',true,'message','Fine of ₦'||amt||' paid. Receipt issued by City Hall.');
end $$;

-- live government events can be attended at City Hall too (same logic, widened gate)
create or replace function public.gov_event_attend(_id uuid) returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me();
begin
  if coalesce(public._rp_slug(me),'') not in ('michael-government','michael-city-hall') then raise exception 'You must be at the Government House or City Hall to do that.'; end if;
  if not exists(select 1 from public.gov_events where id=_id and status='live') then raise exception 'That event is not under way.'; end if;
  insert into public.gov_event_att(event,player_id) values(_id,me) on conflict do nothing;
  return json_build_object('ok',true,'attendees',(select count(*) from public.gov_event_att where event=_id));
end $$;

revoke all on function public.hall_my_zones(), public.hall_fines(), public.hall_pay_fine(uuid) from public, anon;
grant execute on function public.hall_my_zones(), public.hall_fines(), public.hall_pay_fine(uuid) to authenticated;
