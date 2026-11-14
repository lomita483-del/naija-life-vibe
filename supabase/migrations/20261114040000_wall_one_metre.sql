insert into public.furniture_catalog(id,name,category,price,icon,shape,color,size_w,size_d,size_h,model_url,enabled,sort)
values ('wall-1','Wall Piece (1 m)','Walls',8000,'🧱','wall','#1d2742',1,0.2,3,null,true,1200)
on conflict (id) do nothing;
update public.furniture_catalog set enabled=false where id in ('wall-short','wall-long','wall-door-wide');
