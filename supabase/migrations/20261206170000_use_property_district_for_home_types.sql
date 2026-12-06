DO $$
DECLARE
  v_apartment uuid;
  v_estate uuid;
  v_residential uuid;
BEGIN
  SELECT id INTO v_apartment FROM public.locations WHERE slug='michael-apartments' LIMIT 1;
  SELECT id INTO v_estate FROM public.locations WHERE slug='michael-estates' LIMIT 1;
  SELECT id INTO v_residential FROM public.locations WHERE slug='michael-residential-area' LIMIT 1;
  IF v_apartment IS NULL OR v_estate IS NULL OR v_residential IS NULL THEN
    RAISE EXCEPTION 'Required housing districts are missing';
  END IF;
  UPDATE public.houses
  SET location_id = CASE
    WHEN lower(COALESCE(property_type,'')) LIKE '%estate%' THEN v_estate
    WHEN lower(COALESCE(property_type,'')) LIKE '%apartment%' THEN v_apartment
    ELSE v_residential
  END
  WHERE location_id IS DISTINCT FROM CASE
    WHEN lower(COALESCE(property_type,'')) LIKE '%estate%' THEN v_estate
    WHEN lower(COALESCE(property_type,'')) LIKE '%apartment%' THEN v_apartment
    ELSE v_residential
  END;
END $$;

CREATE OR REPLACE FUNCTION public.set_player_home_dimensions()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO ''
AS $function$
DECLARE v_location_slug text;
BEGIN
  SELECT l.slug INTO v_location_slug
  FROM public.houses h JOIN public.locations l ON l.id=h.location_id
  WHERE h.id=NEW.house_id;
  IF v_location_slug='michael-estates' THEN
    NEW.interior_size:=35; NEW.floors_unlocked:=3;
  ELSIF v_location_slug='michael-apartments' THEN
    NEW.interior_size:=24; NEW.floors_unlocked:=1;
  ELSE
    NEW.interior_size:=14; NEW.floors_unlocked:=1;
  END IF;
  RETURN NEW;
END;
$function$;

UPDATE public.player_homes ph
SET interior_size=CASE
      WHEN l.slug='michael-estates' THEN GREATEST(COALESCE(ph.interior_size,35),35)
      WHEN l.slug='michael-apartments' THEN 24
      ELSE 14 END,
    floors_unlocked=CASE WHEN l.slug='michael-estates' THEN 3 ELSE 1 END
FROM public.houses h JOIN public.locations l ON l.id=h.location_id
WHERE h.id=ph.house_id;

CREATE OR REPLACE FUNCTION public.get_my_home()
RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
SELECT COALESCE(jsonb_build_object(
 'home',jsonb_build_object('id',ph.id,'house_id',h.id,'name',h.name,'property_type',h.property_type,
 'neighborhood',h.neighborhood,'zone',h.zone,'description',h.description,'entry_rent',h.entry_rent,
 'weekly_rent',CASE WHEN ph.free_reason LIKE '%Napo%' THEN 0 ELSE h.weekly_rent END,
 'rent_paid_until',ph.rent_paid_until,'free_reason',ph.free_reason,
 'interior_size',ph.interior_size,'floors_unlocked',ph.floors_unlocked,
 'location_id',h.location_id,'location_name',l.name,'location_slug',l.slug,
 'location_building_type',l.activity_config->>'buildingType'),
 'items',(SELECT COALESCE(jsonb_agg(jsonb_build_object('id',hf.id,'item_id',hc.id,'name',hc.name,
 'category',hc.category,'price',hc.price,'tier',hc.tier,'reason',hc.value_reason,'x',hf.pos_x,
 'y',hf.pos_y,'rotation',hf.rotation,'description',hc.description) ORDER BY hc.category,hc.price),'[]'::jsonb)
 FROM public.home_furniture hf JOIN public.home_catalog hc ON hc.id=hf.item_id WHERE hf.player_home_id=ph.id)
), '{"home":null,"items":[]}'::jsonb)
FROM public.player_homes ph JOIN public.houses h ON h.id=ph.house_id
JOIN public.locations l ON l.id=h.location_id
JOIN public.players p ON p.id=ph.player_id
WHERE p.user_id=auth.uid() AND ph.is_primary=true LIMIT 1;
$function$;

CREATE OR REPLACE FUNCTION public.expand_estate_interior(_new_size integer)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO ''
AS $function$
DECLARE
  v_player_id uuid := public._unit_me();
  v_home_id uuid; v_current_size integer; v_location_slug text;
  v_cost bigint; v_balance bigint;
BEGIN
  IF v_player_id IS NULL THEN RAISE EXCEPTION 'Authentication required'; END IF;
  IF _new_size NOT IN (35,40,45,50,55,60) THEN RAISE EXCEPTION 'Choose an estate size from 35x35 to 60x60 in 5m steps'; END IF;
  SELECT ph.id,ph.interior_size,l.slug INTO v_home_id,v_current_size,v_location_slug
  FROM public.player_homes ph JOIN public.houses h ON h.id=ph.house_id
  JOIN public.locations l ON l.id=h.location_id
  WHERE ph.player_id=v_player_id AND ph.is_primary=true FOR UPDATE OF ph;
  IF v_home_id IS NULL THEN RAISE EXCEPTION 'You do not have a primary home'; END IF;
  IF v_location_slug <> 'michael-estates' THEN RAISE EXCEPTION 'Only homes in the Estates district can be expanded'; END IF;
  IF _new_size<=v_current_size THEN RAISE EXCEPTION 'Choose a size larger than your current estate'; END IF;
  IF v_current_size<35 THEN RAISE EXCEPTION 'Estate base size must be at least 35x35'; END IF;
  v_cost:=((_new_size::bigint*_new_size::bigint)-(v_current_size::bigint*v_current_size::bigint))*4000;
  SELECT p.balance INTO v_balance FROM public.players p WHERE p.id=v_player_id FOR UPDATE;
  IF COALESCE(v_balance,0)<v_cost THEN RAISE EXCEPTION 'Insufficient funds. Expansion costs ₦%',to_char(v_cost,'FM999,999,999,999'); END IF;
  UPDATE public.players SET balance=balance-v_cost,updated_at=now() WHERE id=v_player_id;
  UPDATE public.player_homes SET interior_size=_new_size WHERE id=v_home_id;
  RETURN jsonb_build_object('success',true,'old_size',v_current_size,'new_size',_new_size,'cost',v_cost,'balance',v_balance-v_cost);
END;
$function$;