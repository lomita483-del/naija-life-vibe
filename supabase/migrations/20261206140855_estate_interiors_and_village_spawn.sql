-- Estate dimensions, paid expansion, multi-floor access metadata, and new-player village spawn.
ALTER TABLE public.player_homes
  ADD COLUMN IF NOT EXISTS interior_size integer NOT NULL DEFAULT 14,
  ADD COLUMN IF NOT EXISTS floors_unlocked smallint NOT NULL DEFAULT 1;
ALTER TABLE public.player_homes DROP CONSTRAINT IF EXISTS player_homes_interior_size_check;
ALTER TABLE public.player_homes ADD CONSTRAINT player_homes_interior_size_check
  CHECK (interior_size IN (14,24,35,40,45,50,55,60));
ALTER TABLE public.player_homes DROP CONSTRAINT IF EXISTS player_homes_floors_unlocked_check;
ALTER TABLE public.player_homes ADD CONSTRAINT player_homes_floors_unlocked_check
  CHECK (floors_unlocked BETWEEN 1 AND 3);
UPDATE public.player_homes ph
SET interior_size=CASE WHEN lower(h.property_type) LIKE '%estate%' OR lower(h.name) LIKE '%estate%' THEN 35
                       WHEN lower(h.property_type) LIKE '%apartment%' OR lower(h.name) LIKE '%apartment%' THEN 24 ELSE 14 END,
    floors_unlocked=CASE WHEN lower(h.property_type) LIKE '%estate%' OR lower(h.name) LIKE '%estate%' THEN 3 ELSE 1 END
FROM public.houses h WHERE h.id=ph.house_id;

CREATE OR REPLACE FUNCTION public.expand_estate_interior(_new_size integer)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=''
AS $function$
DECLARE
  v_player_id uuid := public._unit_me();
  v_home_id uuid; v_current_size integer; v_property_type text; v_house_name text;
  v_cost bigint; v_balance bigint;
BEGIN
  IF v_player_id IS NULL THEN RAISE EXCEPTION 'Authentication required'; END IF;
  IF _new_size NOT IN (35,40,45,50,55,60) THEN RAISE EXCEPTION 'Choose an estate size from 35x35 to 60x60 in 5m steps'; END IF;
  SELECT ph.id,ph.interior_size,h.property_type,h.name INTO v_home_id,v_current_size,v_property_type,v_house_name
  FROM public.player_homes ph JOIN public.houses h ON h.id=ph.house_id
  WHERE ph.player_id=v_player_id AND ph.is_primary=true FOR UPDATE OF ph;
  IF v_home_id IS NULL THEN RAISE EXCEPTION 'You do not have a primary home'; END IF;
  IF lower(COALESCE(v_property_type,'')) NOT LIKE '%estate%' AND lower(COALESCE(v_house_name,'')) NOT LIKE '%estate%' THEN
    RAISE EXCEPTION 'Only estate interiors can be expanded';
  END IF;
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
REVOKE ALL ON FUNCTION public.expand_estate_interior(integer) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.expand_estate_interior(integer) TO authenticated;

CREATE OR REPLACE FUNCTION public.force_michael_start()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=''
AS $function$
BEGIN
  IF COALESCE(NEW.is_admin,false) AND NEW.location_id IS NOT NULL
     AND EXISTS(SELECT 1 FROM public.locations WHERE id=NEW.location_id AND city_id='oasis') THEN RETURN NEW; END IF;
  IF NEW.location_id IS NULL OR NOT EXISTS(SELECT 1 FROM public.locations WHERE id=NEW.location_id AND city_id='michael_city') THEN
    SELECT id INTO NEW.location_id FROM public.locations WHERE slug='village-community-hall' AND enabled=true LIMIT 1;
  END IF;
  RETURN NEW;
END;
$function$;

CREATE OR REPLACE FUNCTION public.spawn_without_home()
RETURNS json LANGUAGE plpgsql SECURITY DEFINER SET search_path=''
AS $function$
DECLARE me uuid:=public._unit_me(); village_gathering uuid; saved_location uuid;
BEGIN
  IF me IS NULL THEN RETURN json_build_object('moved',false); END IF;
  IF EXISTS(SELECT 1 FROM public.unit_interiors u WHERE u.owner_player_id=me AND public._unit_active(u.mode,u.rent_until)) THEN
    RETURN json_build_object('moved',false);
  END IF;
  SELECT p.location_id INTO saved_location FROM public.players p WHERE p.id=me;
  IF saved_location IS NOT NULL AND EXISTS(SELECT 1 FROM public.locations l WHERE l.id=saved_location) THEN
    RETURN json_build_object('moved',false,'reason','saved_location_preserved');
  END IF;
  SELECT id INTO village_gathering FROM public.locations WHERE slug='village-community-hall' AND enabled=true LIMIT 1;
  IF village_gathering IS NULL THEN RETURN json_build_object('moved',false); END IF;
  UPDATE public.players SET location_id=village_gathering,updated_at=now() WHERE id=me;
  RETURN json_build_object('moved',true,'location_id',village_gathering);
END;
$function$;
REVOKE ALL ON FUNCTION public.spawn_without_home() FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.spawn_without_home() TO authenticated;

UPDATE public.locations SET name='Village Gathering',
 activity_config=COALESCE(activity_config,'{}'::jsonb)||jsonb_build_object('buildingType','gathering','spawnPoint',true)
WHERE slug='village-community-hall';

CREATE OR REPLACE FUNCTION public.get_my_home()
RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path='public'
AS $function$
SELECT COALESCE(jsonb_build_object(
 'home',jsonb_build_object('id',ph.id,'house_id',h.id,'name',h.name,'property_type',h.property_type,
 'neighborhood',h.neighborhood,'zone',h.zone,'description',h.description,'entry_rent',h.entry_rent,
 'weekly_rent',CASE WHEN ph.free_reason LIKE '%Napo%' THEN 0 ELSE h.weekly_rent END,
 'rent_paid_until',ph.rent_paid_until,'free_reason',ph.free_reason,
 'interior_size',ph.interior_size,'floors_unlocked',ph.floors_unlocked),
 'items',(SELECT COALESCE(jsonb_agg(jsonb_build_object('id',hf.id,'item_id',hc.id,'name',hc.name,
 'category',hc.category,'price',hc.price,'tier',hc.tier,'reason',hc.value_reason,'x',hf.pos_x,
 'y',hf.pos_y,'rotation',hf.rotation,'description',hc.description) ORDER BY hc.category,hc.price),'[]'::jsonb)
 FROM public.home_furniture hf JOIN public.home_catalog hc ON hc.id=hf.item_id WHERE hf.player_home_id=ph.id)
), '{"home":null,"items":[]}'::jsonb)
FROM public.player_homes ph JOIN public.houses h ON h.id=ph.house_id JOIN public.players p ON p.id=ph.player_id
WHERE p.user_id=auth.uid() AND ph.is_primary=true LIMIT 1;
$function$;
