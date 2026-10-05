-- OASIS CITY LIFE: nearby witness reports
CREATE OR REPLACE FUNCTION public.attempt_crime(_crime_type text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER SET search_path=public AS $$
DECLARE
  v_user uuid:=auth.uid(); v_player public.players; v_severity int; v_detected boolean; v_escape boolean;
  v_fine bigint; v_jail int; v_incident uuid; v_until timestamptz; v_nearby boolean;
BEGIN
  SELECT * INTO v_player FROM public.players WHERE user_id=v_user FOR UPDATE;
  IF v_player.id IS NULL THEN RAISE EXCEPTION 'Create a character first'; END IF;
  IF v_player.jail_until IS NOT NULL AND v_player.jail_until > now() THEN RAISE EXCEPTION 'You are already in jail'; END IF;
  IF _crime_type NOT IN ('pickpocket','bank_robbery','vip_sneak','counterfeit_goods') THEN RAISE EXCEPTION 'Unknown crime'; END IF;

  v_nearby:=EXISTS(SELECT 1 FROM public.players p WHERE p.location_id=v_player.location_id AND p.id<>v_player.id);
  v_severity:=CASE _crime_type WHEN 'pickpocket' THEN 1 WHEN 'vip_sneak' THEN 2 WHEN 'counterfeit_goods' THEN 3 ELSE 5 END;
  v_detected:=random()<least(.95,
    (CASE _crime_type WHEN 'pickpocket' THEN .28 WHEN 'vip_sneak' THEN .38 WHEN 'counterfeit_goods' THEN .48 ELSE .62 END)
    + CASE WHEN v_nearby THEN .18 ELSE 0 END
  );
  v_escape:=v_detected AND random()<.32;
  IF v_detected AND NOT v_escape THEN
    v_fine:=(20000*v_severity)+floor(random()*50000)::bigint;
    v_jail:=30*v_severity+floor(random()*90)::int;
  ELSE v_fine:=0; v_jail:=0; END IF;

  INSERT INTO public.crime_incidents(suspect_player_id,location_id,crime_type,severity,detected,escaped,arrested,fine_amount,jail_minutes)
  VALUES(v_player.id,v_player.location_id,_crime_type,v_severity,v_detected,v_escape,v_detected AND NOT v_escape,v_fine,v_jail)
  RETURNING id INTO v_incident;

  IF v_detected AND NOT v_escape THEN
    v_until:=now()+make_interval(mins=>v_jail);
    UPDATE public.players SET jail_until=v_until,energy=greatest(0,energy-20) WHERE id=v_player.id;
    INSERT INTO public.legal_cases(player_id,incident_id,status,original_fine,current_fine,original_jail_minutes,current_jail_minutes)
    VALUES(v_player.id,v_incident,'jailed',v_fine,v_fine,v_jail,v_jail);
  END IF;

  RETURN jsonb_build_object(
    'incident_id',v_incident,'detected',v_detected,'escaped',v_escape,
    'arrested',v_detected AND NOT v_escape,'fine',v_fine,'jail_minutes',v_jail,
    'jail_until',v_until,'nearby_witness',v_nearby
  );
END;
$$;
GRANT EXECUTE ON FUNCTION public.attempt_crime(text) TO authenticated;
