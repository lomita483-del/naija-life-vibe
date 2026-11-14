-- Wall paint and tile colours for the player's home (paid when changed).
create table if not exists public.player_home_style (
  player_id uuid primary key references public.players(id) on delete cascade,
  wall_color text check (wall_color ~ '^#[0-9a-fA-F]{6}$'),
  tile_color text check (tile_color ~ '^#[0-9a-fA-F]{6}$'),
  updated_at timestamptz not null default now()
);
alter table public.player_home_style enable row level security;

create or replace function public.home_style_get() returns json language plpgsql security definer set search_path='' as $f$
declare me uuid:=public._unit_me(); r public.player_home_style; rate numeric;
begin
  select sales_tax into rate from public.economy_policy where id=1;
  select * into r from public.player_home_style where player_id=me;
  return json_build_object('wall',r.wall_color,'tile',r.tile_color,'paint_price',10000,'tile_price',20000,'sales_tax',coalesce(rate,0));
end $f$;

create or replace function public.home_style_set(_wall text, _tile text) returns json language plpgsql security definer set search_path='' as $f$
declare me uuid:=public._unit_me(); r public.player_home_style; cost bigint:=0; tax bigint; rate numeric; nw text:=nullif(_wall,''); nt text:=nullif(_tile,'');
begin
  if me is null then raise exception 'Sign in first.'; end if;
  if nw is not null and nw !~ '^#[0-9a-fA-F]{6}$' then raise exception 'Invalid wall colour.'; end if;
  if nt is not null and nt !~ '^#[0-9a-fA-F]{6}$' then raise exception 'Invalid tile colour.'; end if;
  select * into r from public.player_home_style where player_id=me;
  if nw is distinct from r.wall_color then cost:=cost+10000; end if;
  if nt is distinct from r.tile_color then cost:=cost+20000; end if;
  if cost=0 then return json_build_object('ok',true,'charged',0,'message','Nothing changed.'); end if;
  select sales_tax into rate from public.economy_policy where id=1;
  tax:=ceil(cost*coalesce(rate,0)/100.0)::bigint;
  perform public._uni_pay(me,(select auth.uid()),cost+tax,'home_style',json_build_object('wall',nw,'tile',nt,'sales_tax',tax)::jsonb);
  perform public._tax_collect('sales',tax);
  insert into public.player_home_style(player_id,wall_color,tile_color) values(me,nw,nt)
   on conflict(player_id) do update set wall_color=excluded.wall_color,tile_color=excluded.tile_color,updated_at=now();
  return json_build_object('ok',true,'charged',cost+tax,'message','Home redecorated for ₦'||(cost+tax)||'.');
end $f$;
revoke all on function public.home_style_get(), public.home_style_set(text,text) from public, anon;
grant execute on function public.home_style_get(), public.home_style_set(text,text) to authenticated;
