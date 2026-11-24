-- Local travel (walk/bike/bus/car) can never move a player to another city; that is what intercity travel / admin_goto_city are for.
create or replace function public.travel_with_transport(_location_id uuid, _mode text, _speed_boost boolean default false) returns jsonb
language plpgsql security definer set search_path to 'public' as $function$
DECLARE v_player public.players; v_dest public.locations; v_origin public.locations; v_dist numeric; v_price bigint; v_eta int; v_car boolean;
BEGIN
 SELECT * INTO v_player FROM public.players WHERE user_id=auth.uid() FOR UPDATE;
 SELECT * INTO v_dest FROM public.locations WHERE id=_location_id;
 SELECT * INTO v_origin FROM public.locations WHERE id=v_player.location_id;
 IF v_player.id IS NULL OR v_dest.id IS NULL OR v_origin.id IS NULL THEN RAISE EXCEPTION 'Player or location not found'; END IF;
 IF v_player.location_id=_location_id THEN RETURN jsonb_build_object('price',0,'distance_km',0,'eta_seconds',0,'mode',_mode,'arrived',true); END IF;
 IF coalesce(v_origin.city_id,'oasis') <> coalesce(v_dest.city_id,'oasis') THEN RAISE EXCEPTION 'That place is in another city.'; END IF;
 v_dist:=greatest(1,round(sqrt(power((v_dest.map_x-v_origin.map_x)::numeric,2)+power((v_dest.map_y-v_origin.map_y)::numeric,2))*0.35,1));
 IF _mode='walk' THEN v_price:=0; v_eta:=greatest(8,ceil(v_dist*9)::int);
 ELSIF _mode='bike' THEN v_price:=greatest(100,ceil(v_dist/2.5)*100); v_eta:=greatest(6,ceil(v_dist*4)::int);
 ELSIF _mode='keke' THEN v_price:=greatest(200,ceil(v_dist/2.5)*200); v_eta:=greatest(5,ceil(v_dist*3)::int);
 ELSIF _mode='bus' THEN v_price:=greatest(300,ceil(v_dist/2.5)*300); v_eta:=greatest(5,ceil(v_dist*2.5)::int);
 ELSIF _mode='car' THEN
   SELECT EXISTS(SELECT 1 FROM public.owned_vehicles WHERE player_id=v_player.id) INTO v_car;
   IF NOT v_car THEN RAISE EXCEPTION 'You need a personal car'; END IF;
   v_price:=0; v_eta:=greatest(4,ceil(v_dist*2)::int);
 ELSE RAISE EXCEPTION 'Unknown transport'; END IF;
 IF _speed_boost THEN v_price:=v_price+greatest(1000,ceil(v_dist*250)); v_eta:=greatest(3,ceil(v_eta*.55)::int); END IF;
 IF v_player.balance<v_price THEN RAISE EXCEPTION 'You need % for this trip',v_price; END IF;
 IF v_price>0 THEN UPDATE public.players SET balance=balance-v_price,updated_at=now() WHERE id=v_player.id; END IF;
 UPDATE public.players SET location_id=_location_id,updated_at=now() WHERE id=v_player.id;
 RETURN jsonb_build_object('price',v_price,'distance_km',v_dist,'eta_seconds',v_eta,'mode',_mode,'speed_boost',_speed_boost,'arrived',true);
END;
$function$;

-- Admins who travelled to Oasis City for editing are not pulled back to Michael City on load.
create or replace function public.spawn_without_home() returns json
language plpgsql security definer set search_path='' as $$
declare me uuid:=public._unit_me(); rb uuid;
begin
  if me is null then return json_build_object('moved',false); end if;
  if exists(select 1 from public.unit_interiors u where u.owner_player_id=me and public._unit_active(u.mode,u.rent_until)) then
    return json_build_object('moved',false); end if;
  if exists(select 1 from public.players p join public.locations l on l.id=p.location_id where p.id=me and coalesce(p.is_admin,false) and l.city_id='oasis') then
    return json_build_object('moved',false); end if;
  select id into rb from public.locations where slug='michael-city-roundabout' limit 1;
  if rb is null then return json_build_object('moved',false); end if;
  update public.players set location_id=rb where id=me;
  return json_build_object('moved',true,'location_id',rb);
end $$;
