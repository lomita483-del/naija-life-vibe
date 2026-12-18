create or replace function public.lagos_hustle_billboards()
returns table(id uuid, title text, message text, tone text, location_id uuid)
language sql stable security definer set search_path='' as $$
  select b.id,b.title,b.message,b.tone,b.location_id
  from public.lagos_hustle_billboards b
  where b.active and (b.expires_at is null or b.expires_at>now())
  order by b.priority desc, b.created_at desc limit 20 $$;
revoke all on function public.lagos_hustle_billboards() from public, anon;
grant execute on function public.lagos_hustle_billboards() to authenticated;

insert into public.lagos_hustle_billboards(title,message,tone,priority)
select * from (values
 ('Welcome to Oasis City','New here? Open the 🧭 guide for your Oasis Local welcome gift.','emerald',5),
 ('Join the Life app','Pick a life goal, host a home party and join city events for rewards.','violet',4),
 ('Harmattan season','Dusty, windy days across Oasis City. Stay hydrated and keep your home cosy.','amber',3)
) v(t,m,tone,p)
where not exists (select 1 from public.lagos_hustle_billboards);
