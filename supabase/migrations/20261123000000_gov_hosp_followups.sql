-- Follow-ups: elected Deputy Governor, cabinet seat roster for the 3D council chamber, hospital resign + registration by username.
update public.gov_offices set elected=true,appointed_by=null,term_days=7 where code='vice_president';

create or replace function public.gov_cabinet_seats() returns json language sql stable security definer set search_path='' as $$
  select coalesce(json_agg(x order by x.ord),'[]'::json) from (
    select o.rank*1000 as ord,o.title as title,public._rp_pname(h.player_id) as name,h.player_id as player
      from public.gov_holders h join public.gov_offices o on o.code=h.office
     where o.code in ('president','vice_president') and (h.until is null or h.until>now())
    union all
    select 100+row_number() over(order by m.name) as ord,'Commissioner, '||m.name,public._rp_pname(h.player_id),h.player_id
      from public.gov_ministries m join public.gov_holders h on h.office=m.office_code and (h.until is null or h.until>now())
  ) x $$;

create or replace function public.hosp_resign() returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me();
begin
  update public.hosp_staff set status='ended' where player_id=me and status='active'; if not found then raise exception 'You are not a hospital employee.'; end if;
  delete from public.rp_roles where player_id=me and role='medical';
  return json_build_object('ok',true,'message','You have resigned from the hospital.');
end $$;

create or replace function public.hosp_register_user(_username text,_blood text default null,_allergies text default '',_contact text default '') returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me(); t uuid;
begin
  if not (public._h_has(me,array['receptionist','triage_nurse','medical_director']) or public._is_admin_pid(me)) then raise exception 'Only reception staff can register another person.'; end if;
  select id into t from public.players where lower(username)=lower(trim(_username)); if t is null then raise exception 'No player with that username.'; end if;
  return public.hosp_register(t,_blood,_allergies,_contact);
end $$;

do $$ declare f record; begin
  for f in select p.oid::regprocedure as sig from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname in ('gov_cabinet_seats','hosp_resign','hosp_register_user') loop
    execute format('revoke all on function %s from public, anon',f.sig); execute format('grant execute on function %s to authenticated',f.sig); end loop; end $$;
