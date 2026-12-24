-- Westbrook Village clone: copies of every village location at the cloned positions
insert into public.locations (slug,name,description,icon,map_x,map_y,sort_order,enabled,opening_hour,closing_hour,activity_config,city_id,region)
select w.new_slug, regexp_replace(l.name,'^(Oasis City )?Village','Westbrook'), l.description, l.icon, w.mx, w.my, l.sort_order+1000, l.enabled, l.opening_hour, l.closing_hour, l.activity_config, l.city_id, 'Westbrook Village'
from public.locations l
join (values
  ('village-general-store','westbrook-general-store',-259.49,-15.49),
  ('village-provisions','westbrook-provisions',-256.74,-15.49),
  ('village-building-materials','westbrook-building-materials',-253.99,-15.49),
  ('village-bukka','westbrook-bukka',-251.24,-15.49),
  ('village-barber','westbrook-barber',-248.5,-15.49),
  ('village-tailor','westbrook-tailor',-245.75,-15.49),
  ('village-phones','westbrook-phones',-243,-15.49),
  ('village-drinking-spot','westbrook-drinking-spot',-240.25,-15.49),
  ('village-mechanic-workshop','westbrook-mechanic-workshop',-460.3,26.19),
  ('village-spare-parts','westbrook-spare-parts',-454.95,25.94),
  ('village-welding-works','westbrook-welding-works',-452.34,25.68),
  ('village-market','westbrook-market',-451.19,-19.44),
  ('village-market-admin','westbrook-market-admin',-451.69,-20.21),
  ('village-market-mall','westbrook-market-mall',-448.55,-19.96),
  ('village-market-food','westbrook-market-food',-454.15,-20.27),
  ('village-community-hall','westbrook-community-hall',-339.47,-19.19),
  ('village-refinery-office','westbrook-refinery-office',-241.12,-205.76),
  ('village-house-1','westbrook-house-1',-498.64,-20.65),
  ('village-house-2','westbrook-house-2',-418.5,-59.52),
  ('village-house-3','westbrook-house-3',-250.16,-58.51),
  ('village-house-4','westbrook-house-4',-229.37,-55.77),
  ('village-house-5','westbrook-house-5',-198.91,-20.15),
  ('village-house-6','westbrook-house-6',-365.13,20.61),
  ('village-house-7','westbrook-house-7',-344.69,19.69),
  ('village-house-8','westbrook-house-8',-164.19,23.26),
  ('village-house-9','westbrook-house-9',-370.88,-83.9),
  ('village-house-10','westbrook-house-10',-296.91,-84.72),
  ('village-house-11','westbrook-house-11',-381.68,-124.15),
  ('village-house-12','westbrook-house-12',-361.78,-125.06)
) as w(old_slug,new_slug,mx,my) on w.old_slug=l.slug
on conflict (slug) do nothing;

