-- OASIS CITY LIFE: nightlife, NPC dialogue, jail, and EFCC systems
ALTER TABLE public.players
  ADD COLUMN IF NOT EXISTS jail_until timestamptz,
  ADD COLUMN IF NOT EXISTS efcc_risk smallint NOT NULL DEFAULT 0 CHECK (efcc_risk BETWEEN 0 AND 100);

CREATE TABLE IF NOT EXISTS public.city_npcs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  role text NOT NULL,
  location_id uuid NOT NULL REFERENCES public.locations(id) ON DELETE CASCADE,
  personality text NOT NULL DEFAULT 'friendly',
  avatar text,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.city_npcs TO authenticated;
ALTER TABLE public.city_npcs ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Signed-in players can read city NPCs" ON public.city_npcs;
CREATE POLICY "Signed-in players can read city NPCs" ON public.city_npcs FOR SELECT TO authenticated USING (true);

CREATE TABLE IF NOT EXISTS public.nightlife_actions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  player_id uuid NOT NULL REFERENCES public.players(id) ON DELETE CASCADE,
  location_id uuid NOT NULL REFERENCES public.locations(id),
  action_type text NOT NULL,
  amount bigint NOT NULL DEFAULT 0 CHECK (amount >= 0),
  caption text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.nightlife_actions TO authenticated;
ALTER TABLE public.nightlife_actions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Players can read own nightlife actions" ON public.nightlife_actions FOR SELECT TO authenticated
USING (player_id IN (SELECT p.id FROM public.players p WHERE p.user_id = (select auth.uid())));

CREATE TABLE IF NOT EXISTS public.efcc_cases (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  player_id uuid NOT NULL REFERENCES public.players(id) ON DELETE CASCADE,
  trigger text NOT NULL,
  amount bigint NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'watchlist' CHECK (status IN ('watchlist','questioned','cleared','open')),
  note text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.efcc_cases TO authenticated;
ALTER TABLE public.efcc_cases ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Players can read own EFCC cases" ON public.efcc_cases FOR SELECT TO authenticated
USING (player_id IN (SELECT p.id FROM public.players p WHERE p.user_id = (select auth.uid())));

INSERT INTO public.locations (id,slug,name,description,icon,map_x,map_y,sort_order)
VALUES
('a1000000-0000-4000-8000-000000000010','obula-clubhouse','Obula Clubhouse','A loud premium nightlife room for music, dancing, big entrances and big spending.','music-2',64,22,10),
('a1000000-0000-4000-8000-000000000011','dorime-clubhouse','Dorime Clubhouse','Late-night energy, DJs, dancing and VIP tables.','music-2',76,22,11),
('a1000000-0000-4000-8000-000000000012','agba-baller-clubhouse','Agba Baller Clubhouse','A flashy nightlife spot where players can dance, flex and book a table.','music-2',86,27,12),
('a1000000-0000-4000-8000-000000000013','efcc-office','EFCC Office','The Economic and Financial Crimes Commission office. High-spending players may attract questions here.','shield',35,12,13)
ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.city_npcs(name,role,location_id,personality,avatar)
SELECT x.name,x.role,l.id,x.personality,x.avatar
FROM (VALUES
('DJ Shuga','DJ','obula-clubhouse','hype','dj'),
('Mimi','Club Host','obula-clubhouse','playful','host'),
('Oga Flex','VIP Host','dorime-clubhouse','confident','vip'),
('Teni Baller','Dancer','dorime-clubhouse','energetic','dancer'),
('Chief Vibe','Club Owner','agba-baller-clubhouse','business','owner'),
('Kenny','Bartender','agba-baller-clubhouse','friendly','bartender'),
('Officer Dan','Police Officer','police-station','serious','police'),
('Barrister Ada','City Lawyer','police-station','calm','lawyer'),
('Agent Musa','EFCC Officer','efcc-office','professional','efcc'),
('Agent Kemi','EFCC Analyst','efcc-office','observant','efcc'),
('Mama Nkechi','Shop Owner','market','warm','merchant'),
('Coach Femi','Fitness Coach','beach','motivational','coach'),
('Aunty Rose','Nurse','hospital','caring','nurse'),
('Emeka','Bus Driver','bus-terminal','chatty','driver')
) AS x(name,role,slug,personality,avatar)
JOIN public.locations l ON l.slug=x.slug
WHERE NOT EXISTS (
  SELECT 1 FROM public.city_npcs n WHERE n.name=x.name AND n.location_id=l.id
);

CREATE OR REPLACE FUNCTION public.npc_dialogue(_npc_id uuid,_action text)
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE
  v_user uuid:=auth.uid(); v_player public.players; v_npc public.city_npcs; v_reply text;
BEGIN
  SELECT * INTO v_player FROM public.players WHERE user_id=v_user;
  IF v_player.id IS NULL THEN RAISE EXCEPTION 'Create a character first'; END IF;
  SELECT * INTO v_npc FROM public.city_npcs WHERE id=_npc_id;
  IF v_npc.id IS NULL THEN RAISE EXCEPTION 'NPC not found'; END IF;
  IF v_player.location_id <> v_npc.location_id THEN RAISE EXCEPTION 'Travel to this NPC location first'; END IF;
  v_reply:=CASE
    WHEN v_npc.role='DJ' AND _action='talk' THEN 'DJ Shuga: My guy, tonight na music and good vibes. No dulling.'
    WHEN v_npc.role='Club Host' AND _action='talk' THEN 'Mimi: Welcome! You wan dance floor, lounge or VIP?'
    WHEN v_npc.role='VIP Host' AND _action='talk' THEN 'Oga Flex: If your wallet ready, the VIP table is ready too.'
    WHEN v_npc.role='Club Owner' AND _action='talk' THEN 'Chief Vibe: Spend wisely, enjoy yourself and keep the energy positive.'
    WHEN v_npc.role='Police Officer' AND _action='talk' THEN 'Officer Dan: Keep your documents and your head straight. This city watches what happens.'
    WHEN v_npc.role='City Lawyer' AND _action='talk' THEN 'Barrister Ada: If trouble finds you, we can discuss your legal options.'
    WHEN v_npc.role LIKE 'EFCC%' AND _action='talk' THEN 'EFCC: We monitor unusual financial activity. Be ready to explain legitimate sources of funds.'
    ELSE v_npc.name||': Nice seeing you around OASIS CITY.'
  END;
  RETURN jsonb_build_object('npc',v_npc.name,'role',v_npc.role,'reply',v_reply);
END;
$$;
GRANT EXECUTE ON FUNCTION public.npc_dialogue(uuid,text) TO authenticated;

CREATE OR REPLACE FUNCTION public.nightlife_action(_action text)
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE
  v_user uuid:=auth.uid(); v_player public.players; v_loc public.locations;
  v_amount bigint:=0; v_caption text; v_risk int:=0; v_case uuid;
BEGIN
  SELECT * INTO v_player FROM public.players WHERE user_id=v_user FOR UPDATE;
  IF v_player.id IS NULL THEN RAISE EXCEPTION 'Create a character first'; END IF;
  SELECT * INTO v_loc FROM public.locations WHERE id=v_player.location_id;
  IF v_loc.slug NOT IN ('obula-clubhouse','dorime-clubhouse','agba-baller-clubhouse','nightlife-district') THEN
    RAISE EXCEPTION 'Nightlife actions are only available in nightlife venues';
  END IF;
  IF v_player.jail_until IS NOT NULL AND v_player.jail_until > now() THEN RAISE EXCEPTION 'You are in jail until %',v_player.jail_until; END IF;

  CASE _action
    WHEN 'dance' THEN v_amount:=0; v_caption:='You hit the dance floor. The DJ raises the energy and the crowd reacts.';
    WHEN 'buy-drinks' THEN v_amount:=30000; v_caption:='You bought drinks for your table. The night is getting louder.';
    WHEN 'vip-table' THEN v_amount:=250000; v_caption:='You booked a VIP table. Heads turn as the bottle service arrives.';
    WHEN 'big-spend' THEN v_amount:=750000; v_caption:='You made a serious nightlife spend. People notice the flex.';
    WHEN 'club-hop' THEN v_amount:=100000; v_caption:='You club-hopped in style. Your friends are already posting the night.';
    ELSE RAISE EXCEPTION 'Unknown nightlife action';
  END CASE;

  IF v_amount>0 THEN
    UPDATE public.players SET balance=balance-v_amount,energy=greatest(0,energy-8) WHERE id=v_player.id AND balance>=v_amount;
    IF NOT FOUND THEN RAISE EXCEPTION 'Insufficient funds'; END IF;
  ELSE
    UPDATE public.players SET energy=greatest(0,energy-4) WHERE id=v_player.id;
  END IF;

  v_risk:=CASE WHEN v_amount>=750000 THEN 45 WHEN v_amount>=250000 THEN 22 WHEN v_amount>=100000 THEN 8 ELSE 0 END;
  IF v_risk>0 AND random()*100 < v_risk THEN
    UPDATE public.players SET efcc_risk=least(100,efcc_risk+v_risk) WHERE id=v_player.id;
    INSERT INTO public.efcc_cases(player_id,trigger,amount,status,note)
    VALUES(v_player.id,'unusually large nightlife spending',v_amount,'watchlist',
      'Your spending pattern has been flagged for review. This is a suspicion, not a conviction.')
    RETURNING id INTO v_case;
  END IF;

  INSERT INTO public.nightlife_actions(player_id,location_id,action_type,amount,caption)
  VALUES(v_player.id,v_player.location_id,_action,v_amount,v_caption);
  RETURN jsonb_build_object('action',_action,'amount',v_amount,'caption',v_caption,'efcc_flagged',v_case IS NOT NULL,'efcc_case_id',v_case);
END;
$$;
GRANT EXECUTE ON FUNCTION public.nightlife_action(text) TO authenticated;

CREATE OR REPLACE FUNCTION public.attempt_crime(_crime_type text)
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE
  v_user uuid:=auth.uid(); v_player public.players; v_severity int; v_detected boolean; v_escape boolean;
  v_fine bigint; v_jail int; v_incident uuid; v_until timestamptz;
BEGIN
  SELECT * INTO v_player FROM public.players WHERE user_id=v_user FOR UPDATE;
  IF v_player.id IS NULL THEN RAISE EXCEPTION 'Create a character first'; END IF;
  IF v_player.jail_until IS NOT NULL AND v_player.jail_until > now() THEN RAISE EXCEPTION 'You are already in jail'; END IF;
  IF _crime_type NOT IN ('pickpocket','bank_robbery','vip_sneak','counterfeit_goods') THEN RAISE EXCEPTION 'Unknown crime'; END IF;

  v_severity:=CASE _crime_type WHEN 'pickpocket' THEN 1 WHEN 'vip_sneak' THEN 2 WHEN 'counterfeit_goods' THEN 3 ELSE 5 END;
  v_detected:=random()<CASE _crime_type WHEN 'pickpocket' THEN .28 WHEN 'vip_sneak' THEN .38 WHEN 'counterfeit_goods' THEN .48 ELSE .62 END;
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

  RETURN jsonb_build_object('incident_id',v_incident,'detected',v_detected,'escaped',v_escape,'arrested',v_detected AND NOT v_escape,'fine',v_fine,'jail_minutes',v_jail,'jail_until',v_until);
END;
$$;
GRANT EXECUTE ON FUNCTION public.attempt_crime(text) TO authenticated;

CREATE OR REPLACE FUNCTION public.get_my_life_status()
RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
SELECT jsonb_build_object(
 'jailed',p.jail_until IS NOT NULL AND p.jail_until>now(),
 'jail_until',p.jail_until,
 'efcc_risk',p.efcc_risk,
 'open_efcc_cases',(SELECT count(*) FROM public.efcc_cases e WHERE e.player_id=p.id AND e.status IN ('watchlist','questioned','open'))
) FROM public.players p WHERE p.user_id=auth.uid();
$$;
GRANT EXECUTE ON FUNCTION public.get_my_life_status() TO authenticated;
