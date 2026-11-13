insert into public.furniture_catalog(id,name,category,price,icon,shape,color,size_w,size_d,size_h,model_url,enabled,sort) values
('wall-short','Wall Section (2 m)','Walls',15000,'🧱','wall','#1d2742',2,0.2,3,null,true,1201),
('wall-long','Wall Section (4 m)','Walls',28000,'🧱','wall','#1d2742',4,0.2,3,null,true,1202),
('wall-door','Wall with Door (2 m)','Walls',24000,'🚪','walldoor','#1d2742',2,0.2,3,null,true,1203),
('wall-door-wide','Wall with Door (3 m)','Walls',32000,'🚪','walldoor','#1d2742',3,0.2,3,null,true,1204)
on conflict (id) do nothing;
