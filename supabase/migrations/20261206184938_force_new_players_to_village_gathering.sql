CREATE OR REPLACE FUNCTION public.force_michael_start()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
  v_village_gathering uuid;
BEGIN
  IF COALESCE(NEW.is_admin,false)
     AND NEW.location_id IS NOT NULL
     AND EXISTS (
       SELECT 1 FROM public.locations
       WHERE id=NEW.location_id AND city_id='oasis'
     ) THEN
    RETURN NEW;
  END IF;

  SELECT id INTO v_village_gathering
  FROM public.locations
  WHERE slug='village-community-hall' AND enabled=true
  LIMIT 1;

  IF v_village_gathering IS NULL THEN
    RAISE EXCEPTION 'Village Gathering spawn location is missing or disabled';
  END IF;

  NEW.location_id := v_village_gathering;
  RETURN NEW;
END;
$function$;

DROP TRIGGER IF EXISTS players_force_michael ON public.players;
CREATE TRIGGER players_force_michael
BEFORE INSERT ON public.players
FOR EACH ROW
EXECUTE FUNCTION public.force_michael_start();