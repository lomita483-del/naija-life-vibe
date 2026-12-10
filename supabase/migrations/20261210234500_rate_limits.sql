-- Anti-spam cooldowns on player actions that had none (factions, markets, polling). Re-creates each function with a cooldown as its first statement.
do $$
declare r record; def text; secs int;
begin
  for r in
    select p.oid, p.proname,
      case p.proname
        when 'fac_post' then 8 when 'fac_duty_set' then 3
        when 'mk_stall_price' then 2 when 'mk_stall_rename' then 5 when 'mk_stall_release' then 5
        when 'mk_collect' then 3 when 'mk_assistant_apply' then 5 when 'mk_assistant_end' then 5
        when 'mk_mission_claim' then 3 when 'ec_mission_claim' then 3 when 'mk_order_deliver' then 3
        when 'mk_shift_end' then 3 when 'ec_shift_end' then 3 end as secs
    from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public'
      and p.proname in ('fac_post','fac_duty_set','mk_stall_price','mk_stall_rename','mk_stall_release','mk_collect','mk_assistant_apply','mk_assistant_end','mk_mission_claim','ec_mission_claim','mk_order_deliver','mk_shift_end','ec_shift_end')
  loop
    def := pg_get_functiondef(r.oid);
    continue when def ~ '_rp_cd';
    continue when def !~* 'declare\s+me uuid\s*:=';
    def := regexp_replace(def, '\mbegin\M', 'begin perform public._rp_cd(me,''x_' || r.proname || ''',' || r.secs || ');', 'i');
    execute def;
  end loop;
end $$;
