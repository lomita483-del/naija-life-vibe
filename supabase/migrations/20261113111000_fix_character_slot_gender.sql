-- players.gender uses man/woman/... while lagos_character_slots.gender uses male/female; the RPC wrote one value to both, so saving always failed.
create or replace function public.lagos_character_slot(_action text,_slot smallint,_display_name text default null,_gender text default null,_skin_tone text default null,_hair_style text default null,_hair_color text default null,_shirt_color text default null,_outfit_style text default null)
returns jsonb language plpgsql security definer set search_path='' as $f$
declare v_player public.players; v_slot public.lagos_character_slots; pg text; sg text;
begin
 if auth.uid() is null then raise exception 'Sign in to manage characters.'; end if;
 select * into v_player from public.players where user_id=(select auth.uid()) for update;
 if not found then raise exception 'Player profile not found.'; end if;
 if _slot not between 1 and 3 then raise exception 'Choose character slot 1, 2 or 3.'; end if;
 if _action='save' then
  pg:=case lower(coalesce(_gender,'')) when 'male' then 'man' when 'man' then 'man' when 'female' then 'woman' when 'woman' then 'woman' when 'non_binary' then 'non_binary' when 'prefer_not_to_say' then 'prefer_not_to_say' else null end;
  update public.players set display_name=coalesce(nullif(trim(_display_name),''),display_name),
   gender=coalesce(pg,gender),skin_tone=coalesce(_skin_tone,skin_tone),hair_style=coalesce(_hair_style,hair_style),
   hair_color=coalesce(_hair_color,hair_color),shirt_color=coalesce(_shirt_color,shirt_color),
   outfit_style=coalesce(_outfit_style,outfit_style),updated_at=now() where id=v_player.id returning * into v_player;
  sg:=case when v_player.gender='woman' then 'female' else 'male' end;
  insert into public.lagos_character_slots(player_id,slot_no,display_name,gender,skin_tone,hair_style,hair_color,shirt_color,outfit_style)
  values(v_player.id,_slot,v_player.display_name,sg,v_player.skin_tone,v_player.hair_style,v_player.hair_color,v_player.shirt_color,v_player.outfit_style)
  on conflict(player_id,slot_no) do update set display_name=excluded.display_name,gender=excluded.gender,
   skin_tone=excluded.skin_tone,hair_style=excluded.hair_style,hair_color=excluded.hair_color,
   shirt_color=excluded.shirt_color,outfit_style=excluded.outfit_style,updated_at=now()
  returning * into v_slot;
 elsif _action='load' then
  select * into v_slot from public.lagos_character_slots where player_id=v_player.id and slot_no=_slot;
  if not found then raise exception 'This character slot is empty. Save a look into it first.'; end if;
  update public.players set display_name=v_slot.display_name,gender=case when v_slot.gender='female' then 'woman' else 'man' end,skin_tone=v_slot.skin_tone,
   hair_style=v_slot.hair_style,hair_color=v_slot.hair_color,shirt_color=v_slot.shirt_color,
   outfit_style=v_slot.outfit_style,updated_at=now() where id=v_player.id;
 else raise exception 'Unsupported character action.'; end if;
 return jsonb_build_object('slot',_slot,'action',_action,'display_name',coalesce(v_slot.display_name,v_player.display_name),
  'gender',case when coalesce(v_slot.gender,'male')='female' then 'woman' else 'man' end,'skin_tone',coalesce(v_slot.skin_tone,v_player.skin_tone),
  'hair_style',coalesce(v_slot.hair_style,v_player.hair_style),'hair_color',coalesce(v_slot.hair_color,v_player.hair_color),
  'shirt_color',coalesce(v_slot.shirt_color,v_player.shirt_color),'outfit_style',coalesce(v_slot.outfit_style,v_player.outfit_style));
end $f$;
