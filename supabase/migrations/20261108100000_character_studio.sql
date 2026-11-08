-- Character studio: extra look fields and a system-assigned starting background.
alter table public.players
  add column if not exists pants_color text,
  add column if not exists shoe_color text,
  add column if not exists face_style text,
  add column if not exists build_style text;

create or replace function public.update_character_look(
  _skin text,_hair_style text,_hair_color text,_shirt_color text,_outfit_style text,
  _pants_color text,_shoe_color text,_face text,_build text)
returns public.players language plpgsql security definer set search_path='public' as $$
declare v_player public.players;
begin
  if _skin not in ('deep','dark','brown','light_brown','fair')
     or _hair_style not in ('short','low_cut','fade','afro','braids','locs','long','ponytail')
     or _hair_color not in ('black','brown','dark_brown','blonde','red','burgundy','grey','auburn','platinum','blue')
     or _outfit_style not in ('casual','streetwear','native','smart','sport','party','polo','hoodie','jersey','senator','agbada','kaftan','bubu','ankara','gown','two_piece')
     or _face not in ('oval','round','narrow','broad')
     or _build not in ('slim','average','strong')
     or _shirt_color !~ '^(#[0-9a-fA-F]{6}|[a-z_]{3,12})$'
     or _pants_color !~ '^#[0-9a-fA-F]{6}$' or _shoe_color !~ '^#[0-9a-fA-F]{6}$'
  then raise exception 'Invalid character style'; end if;
  update public.players set skin_tone=_skin,hair_style=_hair_style,hair_color=_hair_color,shirt_color=_shirt_color,
    outfit_style=_outfit_style,pants_color=_pants_color,shoe_color=_shoe_color,face_style=_face,build_style=_build,updated_at=now()
  where user_id=auth.uid() returning * into v_player;
  if not found then raise exception 'Character not found'; end if;
  return v_player;
end $$;

create or replace function public.lagos_random_background() returns text
language sql volatile security definer set search_path='' as $$
  select (array['nepo_baby','lapo_hustler','japa_returnee'])[1+floor(random()*3)::int] $$;

revoke all on function public.update_character_look(text,text,text,text,text,text,text,text,text),public.lagos_random_background() from public,anon;
grant execute on function public.update_character_look(text,text,text,text,text,text,text,text,text),public.lagos_random_background() to authenticated;
