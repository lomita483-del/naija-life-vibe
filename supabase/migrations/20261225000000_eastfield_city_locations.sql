-- Eastfield Oasis City: copies of the city's locations at the copied positions
insert into public.locations (slug,name,description,icon,map_x,map_y,sort_order,enabled,opening_hour,closing_hour,activity_config,city_id,region)
select w.new_slug, 'Eastfield ' || replace(l.name,'Oasis City ',''), l.description, l.icon, w.mx, w.my, l.sort_order+2000, l.enabled, l.opening_hour, l.closing_hour, l.activity_config, l.city_id, 'Eastfield Oasis City'
from public.locations l
join (values
  ('michael-polling-unit','eastfield-polling-unit',714.06,-26.98),
  ('michael-stadium','eastfield-stadium',732.29,0.6),
  ('michael-club-party','eastfield-club-party',685.42,3.41),
  ('michael-lounge','eastfield-lounge',667.27,23.93),
  ('michael-bar','eastfield-bar',674.65,23.93),
  ('michael-high-court','eastfield-high-court',819.1,-10.13),
  ('michael-social-grounds','eastfield-social-grounds',791.03,20.97),
  ('michael-residential-area','eastfield-residential-area',665.89,126.98),
  ('michael-retail-shops','eastfield-retail-shops',674.1,44.79),
  ('michael-boutique','eastfield-boutique',694.13,40.2),
  ('michael-car-dealership','eastfield-car-dealership',693.43,47.4),
  ('michael-city-roundabout','eastfield-city-roundabout',711.46,39.92),
  ('michael-hospital','eastfield-hospital',771.35,-10.32),
  ('michael-pharmacy','eastfield-pharmacy',751.19,40.89),
  ('michael-police-station','eastfield-police-station',774.18,41.57),
  ('michael-police','eastfield-police',765.71,35.45),
  ('michael-efcc-office','eastfield-efcc-office',795.72,49.31),
  ('michael-groceries-stores','eastfield-groceries-stores',694.7,25.26),
  ('michael-market-square','eastfield-market-square',665.23,71.25),
  ('michael-market-admin','eastfield-market-admin',666.25,72.79),
  ('michael-market-mall','eastfield-market-mall',659.95,72.28),
  ('michael-market-food','eastfield-market-food',671.17,72.91),
  ('michael-food-stalls','eastfield-food-stalls',688.28,72.95),
  ('michael-transit-hub','eastfield-transit-hub',711.72,74.51),
  ('michael-movie-theater','eastfield-movie-theater',739.21,68.05),
  ('michael-nightlife-venue','eastfield-nightlife-venue',756.51,67.46),
  ('michael-black-market','eastfield-black-market',788.54,78.88),
  ('michael-convenience-store','eastfield-convenience-store',788.54,89.27),
  ('michael-train-station','eastfield-train-station',683.48,102.01),
  ('michael-employment-center','eastfield-employment-center',704.4,104.76),
  ('michael-job-board','eastfield-job-board',717.8,104.76),
  ('michael-ccyaba-center-office','eastfield-ccyaba-center-office',764.32,86.23),
  ('michael-city-hall','eastfield-city-hall',745.67,109.79),
  ('michael-license-center','eastfield-license-center',765.89,108.87),
  ('michael-gas-station','eastfield-gas-station',788.43,113.34),
  ('michael-busstop','eastfield-busstop',769.68,126.06),
  ('michael-central-carpark','eastfield-central-carpark',722.74,20.89),
  ('michael-auction-house','eastfield-auction-house',630.73,126.21),
  ('michael-beach','eastfield-beach',727.34,132.49)
) as w(old_slug,new_slug,mx,my) on w.old_slug=l.slug
on conflict (slug) do nothing;

-- Server checks treat a building in the Westbrook / Eastfield copy exactly like its original, so every job, shop and service works there.
create or replace function public._rp_slug(_pid uuid) returns text language sql security definer stable set search_path='' as $$
  select regexp_replace(regexp_replace(l.slug,'^eastfield-','michael-'),'^westbrook-','village-') from public.players p left join public.locations l on l.id=p.location_id where p.id=_pid $$;
