-- Westbrook Village market clone shares the village market's trade region and may use its offices.
create or replace function public._mk_at(_pid uuid) returns void language plpgsql security definer stable set search_path='' as $$
declare s text:=coalesce(public._rp_slug(_pid),'');
begin if s not in ('michael-market-square','michael-market-admin','michael-market-mall','michael-market-food','village-market','village-market-admin','village-market-mall','village-market-food','westbrook-market','westbrook-market-admin','westbrook-market-mall','westbrook-market-food') then raise exception 'Go to a Market Square first.'; end if; end $$;
create or replace function public._mk_reg_of(_pid uuid) returns text language sql security definer stable set search_path='' as $$
  select case when coalesce(public._rp_slug(_pid),'') ~ '^(village|westbrook)-' then 'village' else 'city' end $$;
