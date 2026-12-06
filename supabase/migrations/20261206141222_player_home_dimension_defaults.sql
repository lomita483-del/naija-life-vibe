CREATE OR REPLACE FUNCTION public.set_player_home_dimensions()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=''
AS $function$
DECLARE v_type text; v_name text;
BEGIN
  SELECT h.property_type,h.name INTO v_type,v_name FROM public.houses h WHERE h.id=NEW.house_id;
  IF lower(COALESCE(v_type,'')) LIKE '%estate%' OR lower(COALESCE(v_name,'')) LIKE '%estate%' THEN
    NEW.interior_size:=35; NEW.floors_unlocked:=3;
  ELSIF lower(COALESCE(v_type,'')) LIKE '%apartment%' OR lower(COALESCE(v_name,'')) LIKE '%apartment%' THEN
    NEW.interior_size:=24; NEW.floors_unlocked:=1;
  ELSE
    NEW.interior_size:=14; NEW.floors_unlocked:=1;
  END IF;
  RETURN NEW;
END;
$function$;
DROP TRIGGER IF EXISTS set_player_home_dimensions ON public.player_homes;
CREATE TRIGGER set_player_home_dimensions
BEFORE INSERT OR UPDATE OF house_id ON public.player_homes
FOR EACH ROW EXECUTE FUNCTION public.set_player_home_dimensions();
