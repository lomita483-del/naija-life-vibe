-- Internal money/ledger/record helpers were callable through the public API (/rest/v1/rpc/...). _gov_spend, for example, moves ministry funds to any player id without any permission check.
-- They are only ever called from other SECURITY DEFINER functions or triggers, so clients never need EXECUTE.
do $$
declare r record;
begin
  for r in
    select p.oid::regprocedure as sig from pg_proc p
    where p.pronamespace = 'public'::regnamespace and p.prokind = 'f'
      and p.proname in ('_gov_spend','_gov_audit','_gov_doc','_gov_note','_gov_motion_close','_gov_budget_enact','_court_log','_court_note','_tax_collect','_election_auto','_gov_ledger','_court_case_notify','_gov_pet_ins','_gov_pet_upd')
  loop
    execute format('revoke execute on function %s from public, anon, authenticated', r.sig);
  end loop;
end $$;
