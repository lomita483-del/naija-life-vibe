CREATE OR REPLACE FUNCTION public._unit_sync_player_home(_player_id uuid,_code text,_slot integer,_mode text,_rent_until timestamptz)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path=''
AS $function$
DECLARE v_area text; v_location_id uuid; v_home_id uuid; v_house_id uuid; v_name text; v_property_type text; v_map_x smallint; v_map_y smallint;
BEGIN
 SELECT u.area INTO v_area FROM public.unit_interiors u WHERE u.building_code=_code AND u.slot=_slot;
 IF v_area IS NULL THEN RAISE EXCEPTION 'No mapped house slot exists for % / %',_code,_slot; END IF;
 SELECT l.id INTO v_location_id FROM public.locations l WHERE l.slug=CASE WHEN v_area='estate' THEN 'michael-estates' ELSE 'michael-residential-area' END AND l.enabled=true;
 IF v_location_id IS NULL THEN RAISE EXCEPTION 'The required Michael City housing district is not available'; END IF;
 v_map_x:=CASE WHEN v_area='estate' THEN 7 ELSE 25 END; v_map_y:=CASE WHEN v_area='estate' THEN 18 ELSE 19 END;
 v_name:=CASE WHEN v_area='estate' THEN 'Estate House ' ELSE 'Residential House ' END||lpad(regexp_replace(_code,'[^0-9]','','g'),2,'0')||' · Interior '||_slot;
 v_property_type:=CASE WHEN v_area='estate' THEN 'Estate Property' ELSE 'Residential Room' END;
 INSERT INTO public.houses(slug,name,property_type,neighborhood,zone,description,location_id,entry_rent,weekly_rent,napo_free,debtor_starter,map_x,map_y,enabled,capacity)
 VALUES('unit-'||_code||'-'||_slot,v_name,v_property_type,CASE WHEN v_area='estate' THEN 'Michael Estates' ELSE 'Michael City Residential Area' END,CASE WHEN v_area='estate' THEN 'Michael City Estate District' ELSE 'Michael City Residential District' END,CASE WHEN v_area='estate' THEN 'Private estate home linked to its mapped Michael City plot.' ELSE 'Private residential home linked to its mapped Michael City plot.' END,v_location_id,0,ceil(public._unit_price(v_area,'rent')::numeric/4)::bigint,false,false,v_map_x,v_map_y,true,2)
 ON CONFLICT(slug) DO UPDATE SET name=excluded.name,property_type=excluded.property_type,neighborhood=excluded.neighborhood,zone=excluded.zone,description=excluded.description,location_id=excluded.location_id,weekly_rent=excluded.weekly_rent,map_x=excluded.map_x,map_y=excluded.map_y,enabled=true
 RETURNING id INTO v_house_id;
 UPDATE public.player_homes SET is_primary=false WHERE player_id=_player_id;
 INSERT INTO public.player_homes(player_id,house_id,is_primary,rent_paid_until,free_reason) VALUES(_player_id,v_house_id,true,CASE WHEN _mode='rented' THEN _rent_until ELSE NULL END,NULL)
 ON CONFLICT(player_id,house_id) DO UPDATE SET is_primary=true,rent_paid_until=excluded.rent_paid_until,free_reason=NULL
 RETURNING id INTO v_home_id;
 UPDATE public.player_homes SET interior_size=CASE WHEN v_area='estate' THEN GREATEST(COALESCE(interior_size,35),35) ELSE 14 END,floors_unlocked=CASE WHEN v_area='estate' THEN 3 ELSE 1 END WHERE id=v_home_id;
 RETURN v_home_id;
END;$function$;
REVOKE ALL ON FUNCTION public._unit_sync_player_home(uuid,text,integer,text,timestamptz) FROM PUBLIC,anon,authenticated;

CREATE OR REPLACE FUNCTION public.unit_buy_interior(_code text,_slot integer)
RETURNS json LANGUAGE plpgsql SECURITY DEFINER SET search_path=''
AS $function$
DECLARE r record; u public.unit_interiors; price bigint; v_home_id uuid;
BEGIN
 SELECT * INTO r FROM public._auction_player();
 IF public._unit_has_any(r.pid) THEN RAISE EXCEPTION 'You already have an interior. Players can rent or buy only one.'; END IF;
 SELECT * INTO u FROM public.unit_interiors WHERE building_code=_code AND slot=_slot FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'No such interior.'; END IF;
 IF public._unit_active(u.mode,u.rent_until) AND u.owner_player_id IS NOT NULL THEN RAISE EXCEPTION 'That interior is already taken.'; END IF;
 price:=public._unit_price(u.area,'buy')/5;
 PERFORM public._uni_pay(r.pid,r.uid,price,'unit_buy',json_build_object('building',_code,'slot',_slot)::jsonb);
 UPDATE public.unit_interiors SET owner_player_id=r.pid,mode='owned',rent_until=NULL WHERE building_code=_code AND slot=_slot;
 v_home_id:=public._unit_sync_player_home(r.pid,_code,_slot,'owned',NULL);
 RETURN json_build_object('ok',true,'home_id',v_home_id,'message','You bought '||_code||' · Interior '||_slot||'. Your mapped home is ready.');
END;$function$;

CREATE OR REPLACE FUNCTION public.unit_rent_interior(_code text,_slot integer)
RETURNS json LANGUAGE plpgsql SECURITY DEFINER SET search_path=''
AS $function$
DECLARE r record; u public.unit_interiors; price bigint; v_until timestamptz; v_home_id uuid;
BEGIN
 SELECT * INTO r FROM public._auction_player();
 IF public._unit_has_any(r.pid) THEN RAISE EXCEPTION 'You already have an interior. Players can rent or buy only one.'; END IF;
 SELECT * INTO u FROM public.unit_interiors WHERE building_code=_code AND slot=_slot FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'No such interior.'; END IF;
 IF public._unit_active(u.mode,u.rent_until) AND u.owner_player_id IS NOT NULL THEN RAISE EXCEPTION 'That interior is already taken.'; END IF;
 price:=public._unit_price(u.area,'rent'); v_until:=now()+interval '30 days';
 PERFORM public._uni_pay(r.pid,r.uid,price,'unit_rent',json_build_object('building',_code,'slot',_slot,'days',30)::jsonb);
 UPDATE public.unit_interiors SET owner_player_id=r.pid,mode='rented',rent_until=v_until WHERE building_code=_code AND slot=_slot;
 v_home_id:=public._unit_sync_player_home(r.pid,_code,_slot,'rented',v_until);
 RETURN json_build_object('ok',true,'home_id',v_home_id,'rent_until',v_until,'message','You now rent '||_code||' · Interior '||_slot||' for 30 days. Your mapped home is ready.');
END;$function$;
REVOKE ALL ON FUNCTION public.unit_buy_interior(text,integer),public.unit_rent_interior(text,integer) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.unit_buy_interior(text,integer),public.unit_rent_interior(text,integer) TO authenticated;

DO $backfill$
DECLARE r record;
BEGIN
 FOR r IN SELECT DISTINCT ON (u.owner_player_id) u.owner_player_id,u.building_code,u.slot,u.mode,u.rent_until
  FROM public.unit_interiors u WHERE u.owner_player_id IS NOT NULL AND public._unit_active(u.mode,u.rent_until)
  ORDER BY u.owner_player_id,u.building_code,u.slot
 LOOP PERFORM public._unit_sync_player_home(r.owner_player_id,r.building_code,r.slot,r.mode,r.rent_until); END LOOP;
END;$backfill$;