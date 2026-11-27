-- Players have to be physically at the right kind of building:
--   hospital .......... treatment, insurance, bookings, hospital bills, patient registration
--   government house .. civilian registrations (company, party, candidacy, petitions)
--   market / shops .... buying goods (the phone "Buy" tab no longer works from the street)
--   commercial places . starting a work shift
create or replace function public._need_kind(_kinds text[], _what text) returns void language plpgsql security definer set search_path='' as $$
declare k text;
begin
  if auth.uid() is null then return; end if;   -- internal / service callers
  select l.activity_config->>'buildingType' into k from public.players p join public.locations l on l.id=p.location_id where p.user_id=auth.uid();
  if k is null or not (k = any(_kinds)) then raise exception 'You must be at %. Travel there first.', _what; end if;
end $$;
revoke all on function public._need_kind(text[],text) from public, anon;
grant execute on function public._need_kind(text[],text) to authenticated;

do $$
declare
  rec record; def text; chk text;
begin
  for rec in select * from (values
    ('doctor_treat','hospital','the hospital'),
    ('hospital_emergency','hospital','the hospital'),
    ('hospital_insure','hospital','the hospital'),
    ('hosp_book','hospital','the hospital'),
    ('hosp_pay','hospital','the hospital'),
    ('hosp_pay_all','hospital','the hospital'),
    ('hosp_register_user','hospital','the hospital'),
    ('gov_company_register','government','Government House'),
    ('company_found','government','Government House'),
    ('candidate_register','government','Government House'),
    ('party_create','government','Government House'),
    ('gov_petition_submit','government','Government House'),
    ('lagos_buy_item','shop','a market or shop'),
    ('lagos_hustle_begin_work_shift','commercial','a place of work (office, market, shop, venue)')
  ) as t(fn,kind,what)
  loop
    chk := case rec.kind
      when 'hospital' then 'array[''hospital'']'
      when 'government' then 'array[''government'',''city_hall'']'
      when 'shop' then 'array[''market'',''grocery'',''convenience'',''retail'',''boutique'',''pharmacy'',''food'',''food_stalls'',''gas'',''gas_station'',''black_market'',''hospital'']'
      else 'array[''office'',''market'',''retail'',''grocery'',''convenience'',''boutique'',''government'',''city_hall'',''nightlife'',''club'',''lounge'',''bar'',''employment'',''job_board'',''food'',''food_stalls'',''gas'',''gas_station'',''dealership'',''casino'',''cinema'',''efcc'',''police'',''police_station'']'
    end;
    for def in select pg_get_functiondef(p.oid) from pg_proc p where p.pronamespace='public'::regnamespace and p.proname=rec.fn and p.prolang=(select oid from pg_language where lanname='plpgsql') and pg_get_functiondef(p.oid) not like '%_need_kind(%'
    loop
      def := regexp_replace(def, '\mbegin\M', 'begin perform public._need_kind('||chk||','||quote_literal(rec.what)||');', 'i');
      execute def;
    end loop;
  end loop;
end $$;
