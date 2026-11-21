create table if not exists public.gov_desk_activities (
  id uuid primary key default gen_random_uuid(),
  building text not null check (building in ('government_house','high_court')),
  department text not null,
  desk_code text not null,
  desk_name text not null,
  activity_code text not null,
  activity_name text not null,
  description text not null default '',
  office_code text,
  court_zone text,
  skill_reward smallint not null default 1 check (skill_reward between 0 and 10),
  energy_cost smallint not null default 2 check (energy_cost between 0 and 100),
  enabled boolean not null default true,
  created_at timestamptz not null default now(),
  constraint gov_desk_activity_access_check check (
    (building = 'government_house' and office_code is not null and court_zone is null)
    or (building = 'high_court' and court_zone is not null and office_code is null)
  ),
  unique(building, desk_code, activity_code)
);
create table if not exists public.gov_desk_activity_log (
  id bigint generated always as identity primary key,
  player_id uuid not null references public.players(id) on delete cascade,
  activity_id uuid not null references public.gov_desk_activities(id) on delete restrict,
  building text not null,
  desk_code text not null,
  activity_code text not null,
  completed_at timestamptz not null default now(),
  skill_reward smallint not null default 0
);
create index if not exists gov_desk_activity_log_player_time_idx on public.gov_desk_activity_log(player_id, completed_at desc);
create index if not exists gov_desk_activity_log_activity_time_idx on public.gov_desk_activity_log(activity_id, completed_at desc);
alter table public.gov_desk_activities enable row level security;
alter table public.gov_desk_activity_log enable row level security;
drop policy if exists "Anyone can view enabled government desk activities" on public.gov_desk_activities;
create policy "Anyone can view enabled government desk activities" on public.gov_desk_activities for select to authenticated using (enabled = true);
drop policy if exists "Players can view their own government desk activity history" on public.gov_desk_activity_log;
create policy "Players can view their own government desk activity history" on public.gov_desk_activity_log for select to authenticated using (player_id = (select public._rp_me()));
revoke insert, update, delete on public.gov_desk_activities from anon, authenticated;
revoke insert, update, delete on public.gov_desk_activity_log from anon, authenticated;
grant select on public.gov_desk_activities, public.gov_desk_activity_log to authenticated;
grant usage, select on sequence public.gov_desk_activity_log_id_seq to authenticated;

insert into public.gov_desk_activities
(building,department,desk_code,desk_name,activity_code,activity_name,description,office_code,court_zone,skill_reward,energy_cost)
values
('government_house','Office of the President','president_desk','President''s Office','review_briefings','Review Cabinet Briefings','Read and approve policy briefings submitted by ministers.','president',null,2,3),
('government_house','Office of the President','president_desk','President''s Office','sign_executive_order','Sign Executive Order','Issue an executive directive for the city administration.','president',null,3,4),
('government_house','Office of the Vice President','vice_president_desk','Vice President''s Office','coordinate_ministers','Coordinate Ministers','Coordinate inter-ministerial work and report progress to the President.','vice_president',null,2,3),
('government_house','Ministry of Finance','finance_desk','Ministry of Finance','review_budget','Review Budget Proposal','Review departmental budgets and expenditure requests.','minister_finance',null,2,3),
('government_house','Ministry of Finance','finance_desk','Ministry of Finance','approve_disbursement','Approve Treasury Disbursement','Authorize a verified public project disbursement.','minister_finance',null,3,4),
('government_house','Ministry of Health','health_desk','Ministry of Health','review_health_report','Review Health Report','Review hospital capacity, medicine and public health reports.','minister_health',null,2,3),
('government_house','Ministry of Health','health_desk','Ministry of Health','launch_health_programme','Launch Health Programme','Create a city-wide public health initiative.','minister_health',null,3,4),
('government_house','Ministry of Police Affairs','police_affairs_desk','Ministry of Police Affairs','review_security_brief','Review Security Brief','Review crime statistics and police deployment reports.','minister_police',null,2,3),
('government_house','Ministry of Police Affairs','police_affairs_desk','Ministry of Police Affairs','issue_security_directive','Issue Security Directive','Issue an administrative directive to the police command.','minister_police',null,3,4),
('government_house','Ministry of Education','education_desk','Ministry of Education','review_school_report','Review School Report','Review school attendance, staffing and facility reports.','minister_education',null,2,3),
('government_house','Ministry of Education','education_desk','Ministry of Education','approve_scholarship','Approve Scholarship Programme','Approve a public scholarship or skills programme.','minister_education',null,3,4),
('government_house','INEC Commission','inec_desk','INEC Chairman''s Office','review_voter_register','Review Voter Register','Audit voter registration and polling-unit readiness.','inec_chairman',null,2,3),
('government_house','INEC Commission','inec_desk','INEC Chairman''s Office','publish_election_notice','Publish Election Notice','Publish an official election timetable notice.','inec_chairman',null,3,4),
('government_house','Office of the Mayor','mayor_desk','Mayor''s Office','review_city_requests','Review City Requests','Review resident petitions and local service requests.','mayor',null,2,3),
('government_house','Office of the Mayor','mayor_desk','Mayor''s Office','issue_city_directive','Issue City Directive','Issue a local directive to city departments.','mayor',null,3,4),
('government_house','Senate Office','senate_desk','Senate Office','review_bill','Review Legislative Bill','Examine a proposed bill before legislative debate.','senator',null,2,3),
('government_house','Senate Office','senate_desk','Senate Office','record_vote','Record Legislative Vote','Cast and record a vote on a bill.','senator',null,2,2),
('high_court','Court Registry','court_registry','Court Registry','file_case','File Case','Register a new case and issue its filing reference.',null,'admin',2,3),
('high_court','Court Registry','court_registry','Court Registry','schedule_hearing','Schedule Hearing','Assign a hearing date and courtroom for a case.',null,'admin',2,3),
('high_court','Judicial Chambers','judicial_chambers','Judge''s Chambers','review_case_file','Review Case File','Read evidence, filings and submissions before a hearing.',null,'chambers',2,3),
('high_court','Judicial Chambers','judicial_chambers','Judge''s Chambers','write_ruling','Prepare Court Ruling','Draft a reasoned ruling for a case before the court.',null,'chambers',3,4),
('high_court','Courtroom','courtroom_bench','Courtroom','open_hearing','Open Court Hearing','Call the court to order and commence a scheduled hearing.',null,'legal',2,3),
('high_court','Courtroom','courtroom_bench','Courtroom','deliver_judgment','Deliver Judgment','Deliver and record the court''s judgment in an assigned case.',null,'chambers',3,4),
('high_court','Prosecution Office','prosecution_desk','Prosecution Office','prepare_charge','Prepare Charge Sheet','Prepare charges and evidence for a prosecution case.',null,'legal',2,3),
('high_court','Public Defender Office','defender_desk','Public Defender Office','prepare_defence','Prepare Defence','Review a defendant''s case and prepare a defence submission.',null,'lawyer',2,3),
('high_court','Bailiff Office','bailiff_desk','Court Bailiff Office','serve_summons','Serve Court Summons','Prepare and record service of court summons.',null,'admin',1,2),
('high_court','Evidence Office','evidence_desk','Evidence & Records Office','register_evidence','Register Evidence','Log submitted evidence and maintain chain-of-custody records.',null,'admin',1,2)
on conflict (building,desk_code,activity_code) do update set
 department=excluded.department, desk_name=excluded.desk_name, activity_name=excluded.activity_name,
 description=excluded.description, office_code=excluded.office_code, court_zone=excluded.court_zone,
 skill_reward=excluded.skill_reward, energy_cost=excluded.energy_cost, enabled=true;

create or replace function public.perform_gov_desk_activity(_activity_id uuid)
returns json language plpgsql security definer set search_path = ''
as $$
declare me uuid := public._rp_me(); a public.gov_desk_activities%rowtype; has_access boolean := false; current_energy integer;
begin
  if me is null then raise exception 'You must be logged in to use this office.'; end if;
  select * into a from public.gov_desk_activities where id = _activity_id and enabled = true;
  if not found then raise exception 'This office activity is unavailable.'; end if;
  if a.building = 'government_house' then
    has_access := public._is_admin_pid(me) or public._office(me, a.office_code);
  else
    has_access := public._is_admin_pid(me) or coalesce((public.court_access()::jsonb ->> a.court_zone)::boolean, false);
  end if;
  if not has_access then raise exception 'You do not hold the required office or court role for this desk.'; end if;
  if exists(select 1 from public.gov_desk_activity_log l where l.player_id=me and l.activity_id=a.id and l.completed_at>now()-interval '10 minutes') then
    raise exception 'Please wait before repeating this desk activity.';
  end if;
  select energy into current_energy from public.players where id=me for update;
  if current_energy is null then raise exception 'Player profile not found.'; end if;
  if current_energy < a.energy_cost then raise exception 'Not enough energy to complete this activity.'; end if;
  update public.players set energy=greatest(0,energy-a.energy_cost), skill_corporate=skill_corporate+a.skill_reward, updated_at=now() where id=me;
  insert into public.gov_desk_activity_log(player_id,activity_id,building,desk_code,activity_code,skill_reward) values(me,a.id,a.building,a.desk_code,a.activity_code,a.skill_reward);
  insert into public.player_activity_log(player_id,action) values(me,'Office activity: '||a.activity_name);
  return json_build_object('success',true,'activity',a.activity_name,'desk',a.desk_name,'energy_cost',a.energy_cost,'skill_reward',a.skill_reward);
end;
$$;
revoke all on function public.perform_gov_desk_activity(uuid) from public, anon;
grant execute on function public.perform_gov_desk_activity(uuid) to authenticated;
