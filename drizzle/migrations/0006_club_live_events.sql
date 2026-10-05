-- Oasis City Life 0006: shared clubhouse live events and tap-to-collect money drops.

DROP POLICY IF EXISTS "Players can read own nightlife actions" ON public.nightlife_actions;
CREATE POLICY "Players can read clubhouse nightlife actions" ON public.nightlife_actions
FOR SELECT TO authenticated USING (true);

CREATE TABLE IF NOT EXISTS public.club_drops (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  nightlife_action_id uuid NOT NULL REFERENCES public.nightlife_actions(id) ON DELETE CASCADE,
  value bigint NOT NULL CHECK (value > 0),
  pos_x numeric(6,2) NOT NULL CHECK (pos_x BETWEEN 2 AND 98),
  pos_y numeric(6,2) NOT NULL CHECK (pos_y BETWEEN 2 AND 98),
  claimed_by uuid REFERENCES public.players(id) ON DELETE SET NULL,
  claimed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.club_drops TO authenticated;
ALTER TABLE public.club_drops ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Players can see unclaimed clubhouse drops" ON public.club_drops
FOR SELECT TO authenticated USING (claimed_by IS NULL OR claimed_by IN (SELECT id FROM public.players WHERE user_id=(select auth.uid())));

CREATE OR REPLACE FUNCTION public.claim_club_drop(_drop_id uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE v_player public.players; v_drop public.club_drops;
BEGIN
 SELECT p.* INTO v_player FROM public.players p WHERE p.user_id=auth.uid() FOR UPDATE;
 SELECT * INTO v_drop FROM public.club_drops WHERE id=_drop_id FOR UPDATE;
 IF v_player.id IS NULL OR v_drop.id IS NULL THEN RAISE EXCEPTION 'Drop not found'; END IF;
 IF v_drop.claimed_by IS NOT NULL THEN RETURN jsonb_build_object('claimed',false,'value',0); END IF;
 UPDATE public.club_drops SET claimed_by=v_player.id,claimed_at=now() WHERE id=_drop_id AND claimed_by IS NULL;
 IF NOT FOUND THEN RETURN jsonb_build_object('claimed',false,'value',0); END IF;
 UPDATE public.players SET balance=balance+v_drop.value,updated_at=now() WHERE id=v_player.id;
 RETURN jsonb_build_object('claimed',true,'value',v_drop.value);
END;
$$;
GRANT EXECUTE ON FUNCTION public.claim_club_drop(uuid) TO authenticated;

CREATE OR REPLACE FUNCTION public.nightlife_action(_action text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE
 v_player public.players; v_loc public.locations; v_amount bigint:=0; v_caption text; v_risk int:=0; v_case uuid; v_tier text:='none'; v_bottles int:=0; v_action_id uuid; v_drop_count int:=0; v_drop_value bigint:=0; v_chain int:=0; i int;
BEGIN
 SELECT * INTO v_player FROM public.players WHERE user_id=auth.uid() FOR UPDATE;
 SELECT * INTO v_loc FROM public.locations WHERE id=v_player.location_id;
 IF v_player.id IS NULL OR v_loc.slug<>'clubhouse' THEN RAISE EXCEPTION 'Enter The Clubhouse first'; END IF;
 IF v_player.jail_until IS NOT NULL AND v_player.jail_until>now() THEN RAISE EXCEPTION 'You are in jail until %',v_player.jail_until; END IF;

 CASE _action
 WHEN 'dance' THEN v_caption:=v_player.display_name||' is dancing. The DJ is not slowing down.';
 WHEN 'spray-10000' THEN v_amount:=10000; v_tier:='MONEY SPRAY'; v_caption:='💸 '+v_player.display_name+' just sprayed ₦10,000! Notes are flying across the club — tap fast to catch the money!'; v_drop_count:=5; v_drop_value:=100;
 WHEN 'spray-100000' THEN v_amount:=100000; v_tier:='HYPE MAN'; v_caption:='🔥 HYPE MAN: '+v_player.display_name+' is making it rain with ₦100,000! The whole clubhouse is watching!'; v_drop_count:=10; v_drop_value:=1000;
 WHEN 'spray-1000000' THEN v_amount:=1000000; SELECT count(*) INTO v_chain FROM public.nightlife_actions WHERE player_id=v_player.id AND action_type='spray-1000000' AND created_at>now()-interval '5 minutes'; IF v_chain>=2 THEN v_tier:='ODOGWU'; v_caption:='🚨 ODOGWU IS HERE! '+v_player.display_name+' has sprayed ₦1,000,000 three times or more! The hype man is shouting the name again — the clubhouse is going crazy!'; ELSE v_tier:='RICH MAN'; v_caption:='👑 RICH MAN: '+v_player.display_name+' just dropped ₦1,000,000! The hype man is calling '+v_player.display_name+' the RICH MAN!'; END IF; v_drop_count:=15; v_drop_value:=5000;
 WHEN 'spray-3000000' THEN v_amount:=3000000; v_tier:='ODOGWU'; v_caption:='🚨 ODOGWU IS HERE! '+v_player.display_name+' just sprayed ₦3,000,000! The DJ turns it up and the money rain starts again!'; v_drop_count:=25; v_drop_value:=10000;
 WHEN 'spray-10000000' THEN v_amount:=10000000; v_tier:='MEGA HYPE'; v_caption:='✨💸 '+v_player.display_name+' JUST DROPPED ₦10,000,000! Lights flash faster, shiny particles reflect across the screen and the whole clubhouse erupts!'; v_drop_count:=40; v_drop_value:=25000;
 WHEN 'drink-obule' THEN v_amount:=1000000; v_bottles:=5; v_tier:='OBULE'; v_caption:='🍾 OBULE! '+v_player.display_name+' ordered 5 bottles for ₦1,000,000. Bottles are dangling through the crowd!';
 WHEN 'drink-dorime' THEN v_amount:=5000000; v_bottles:=20; v_tier:='DORIME'; v_caption:='🍾💃 DORIME! '+v_player.display_name+' ordered 20 bottles for ₦5,000,000. The crowd is moving and the bottle service is taking over!';
 WHEN 'drink-agbga' THEN v_amount:=10000000; v_bottles:=30; v_tier:='AGBGA DOLLAR ODOGWU'; v_caption:='🍾🪩 AGBGA DOLLAR ODOGWU IN TOWN! '+v_player.display_name+' ordered 30 bottles for ₦10,000,000. Bottles, dancers, banners, sparkles and the DJ are taking over the screen!';
 ELSE RAISE EXCEPTION 'Unknown clubhouse action';
 END CASE;

 IF v_amount>0 THEN
   UPDATE public.players SET balance=balance-v_amount,energy=greatest(0,energy-8),updated_at=now() WHERE id=v_player.id AND balance>=v_amount;
   IF NOT FOUND THEN RAISE EXCEPTION 'Insufficient funds'; END IF;
 END IF;

 v_risk:=CASE WHEN v_amount>=10000000 THEN 70 WHEN v_amount>=5000000 THEN 55 WHEN v_amount>=1000000 THEN 40 WHEN v_amount>=100000 THEN 15 ELSE 0 END;
 IF v_risk>0 AND random()*100<v_risk THEN
   UPDATE public.players SET efcc_risk=least(100,efcc_risk+v_risk) WHERE id=v_player.id;
   INSERT INTO public.efcc_cases(player_id,trigger,amount,status,note)
   VALUES(v_player.id,'unusually large clubhouse spending',v_amount,'watchlist','Your spending pattern has been flagged for review. This is a game-world suspicion, not a conviction.')
   RETURNING id INTO v_case;
 END IF;

 INSERT INTO public.nightlife_actions(player_id,location_id,action_type,amount,caption)
 VALUES(v_player.id,v_player.location_id,_action,v_amount,v_caption)
 RETURNING id INTO v_action_id;

 IF v_drop_count>0 THEN
   FOR i IN 1..v_drop_count LOOP
     INSERT INTO public.club_drops(nightlife_action_id,value,pos_x,pos_y)
     VALUES(v_action_id,v_drop_value,5+floor(random()*90),5+floor(random()*90));
   END LOOP;
 END IF;

 RETURN jsonb_build_object('action',_action,'amount',v_amount,'caption',v_caption,'efcc_flagged',v_case IS NOT NULL,'efcc_case_id',v_case,'tier',v_tier,'bottles',v_bottles,'display_name',v_player.display_name,'action_id',v_action_id,'drop_count',v_drop_count);
END;
$$;
GRANT EXECUTE ON FUNCTION public.nightlife_action(text) TO authenticated;

DO $$ BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.nightlife_actions;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
DO $$ BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.club_drops;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
