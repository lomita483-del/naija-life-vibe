-- West Market Yard: 12 extra city stalls (S21-S32). Rent copied from comparable existing stalls; idempotent.
insert into public.mk_stalls(id,kind,dept,label,rent,floor,region)
select v.id,'stall',v.dept,v.label,(select rent from public.mk_stalls where id=v.src),0,'city'
from (values
 ('S21','Food & groceries','Garri & beans','S01'),('S22','Food & groceries','Palm oil & spices','S01'),('S23','Food & groceries','Poultry & eggs','S01'),
 ('S24','Food & groceries','Bread & snacks','S01'),('S25','Food & groceries','Yam & cassava','S01'),
 ('S26','Household & general','Mats & bedding','S09'),('S27','Household & general','Cookware','S09'),('S28','Household & general','Soap & detergents','S09'),
 ('S29','Clothing & fashion','Ankara & lace','S13'),('S30','Clothing & fashion','Second-hand wear','S13'),
 ('S31','Electronics','Solar & inverters','S15'),('S32','Electronics','Cables & chargers','S15')
) as v(id,dept,label,src)
on conflict (id) do nothing;
