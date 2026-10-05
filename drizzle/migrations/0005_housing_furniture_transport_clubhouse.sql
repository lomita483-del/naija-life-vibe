-- Oasis City Life 0005: homes, furnishing, character styling, transport and shared clubhouse.

ALTER TABLE public.players
  ADD COLUMN IF NOT EXISTS skin_tone text NOT NULL DEFAULT 'brown',
  ADD COLUMN IF NOT EXISTS hair_style text NOT NULL DEFAULT 'short',
  ADD COLUMN IF NOT EXISTS hair_color text NOT NULL DEFAULT 'black',
  ADD COLUMN IF NOT EXISTS shirt_color text NOT NULL DEFAULT 'white',
  ADD COLUMN IF NOT EXISTS outfit_style text NOT NULL DEFAULT 'casual';

CREATE UNIQUE INDEX IF NOT EXISTS players_display_name_lower_uq ON public.players (lower(trim(display_name)));

CREATE TABLE IF NOT EXISTS public.houses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  name text NOT NULL,
  property_type text NOT NULL,
  neighborhood text NOT NULL,
  zone text NOT NULL,
  description text NOT NULL,
  location_id uuid REFERENCES public.locations(id) ON DELETE SET NULL,
  entry_rent bigint NOT NULL DEFAULT 0 CHECK (entry_rent >= 0),
  weekly_rent bigint NOT NULL DEFAULT 0 CHECK (weekly_rent >= 0),
  napo_free boolean NOT NULL DEFAULT false,
  debtor_starter boolean NOT NULL DEFAULT false,
  map_x smallint NOT NULL DEFAULT 50 CHECK (map_x BETWEEN 0 AND 100),
  map_y smallint NOT NULL DEFAULT 50 CHECK (map_y BETWEEN 0 AND 100),
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.houses TO authenticated;
ALTER TABLE public.houses ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Players can read houses" ON public.houses;
CREATE POLICY "Players can read houses" ON public.houses FOR SELECT TO authenticated USING (true);

CREATE TABLE IF NOT EXISTS public.home_catalog (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  category text NOT NULL,
  name text NOT NULL,
  description text NOT NULL,
  price bigint NOT NULL CHECK (price >= 0),
  tier text NOT NULL,
  value_reason text NOT NULL,
  room text NOT NULL DEFAULT 'any',
  icon text,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(category,name)
);
GRANT SELECT ON public.home_catalog TO authenticated;
ALTER TABLE public.home_catalog ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Players can read home catalog" ON public.home_catalog;
CREATE POLICY "Players can read home catalog" ON public.home_catalog FOR SELECT TO authenticated USING (true);

CREATE TABLE IF NOT EXISTS public.player_homes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  player_id uuid NOT NULL REFERENCES public.players(id) ON DELETE CASCADE,
  house_id uuid NOT NULL REFERENCES public.houses(id) ON DELETE CASCADE,
  is_primary boolean NOT NULL DEFAULT true,
  rent_paid_until timestamptz,
  free_reason text,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(player_id, house_id)
);
GRANT SELECT ON public.player_homes TO authenticated;
ALTER TABLE public.player_homes ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Players can read own homes" ON public.player_homes;
CREATE POLICY "Players can read own homes" ON public.player_homes FOR SELECT TO authenticated
USING (player_id IN (SELECT id FROM public.players WHERE user_id=(select auth.uid())));

CREATE TABLE IF NOT EXISTS public.home_furniture (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  player_home_id uuid NOT NULL REFERENCES public.player_homes(id) ON DELETE CASCADE,
  item_id uuid NOT NULL REFERENCES public.home_catalog(id) ON DELETE CASCADE,
  pos_x numeric(6,2) NOT NULL DEFAULT 50 CHECK (pos_x BETWEEN 0 AND 100),
  pos_y numeric(6,2) NOT NULL DEFAULT 50 CHECK (pos_y BETWEEN 0 AND 100),
  rotation numeric(7,2) NOT NULL DEFAULT 0,
  quantity integer NOT NULL DEFAULT 1 CHECK (quantity > 0),
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.home_furniture TO authenticated;
ALTER TABLE public.home_furniture ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Players can read own home furniture" ON public.home_furniture;
CREATE POLICY "Players can read own home furniture" ON public.home_furniture FOR SELECT TO authenticated
USING (player_home_id IN (
  SELECT ph.id FROM public.player_homes ph
  JOIN public.players p ON p.id=ph.player_id
  WHERE p.user_id=(select auth.uid())
));

INSERT INTO public.home_catalog(category,name,description,price,tier,value_reason)
VALUES
('bedroom','Small Local Mat','Simple local floor mat for a starter room.',0,'Starter','Free starter essential.'),
('bedroom','Foam Mattress','Simple starter foam mattress; basic comfort.',15000,'Basic','Affordable foam, no frame.'),
('bedroom','Metal Bed Frame','Sturdy local metal frame.',45000,'Standard','Stronger frame and longer life.'),
('bedroom','Fabric Bed','Padded fabric bed with headboard.',120000,'Premium','Better finish and padded headboard.'),
('bedroom','Queen Storage Bed','Queen bed with under-bed storage.',280000,'Luxury','Larger frame, storage and premium finish.'),
('bedroom','King Smart Bed','King bed with reading lights and USB charging.',650000,'Elite','Large size, integrated lighting and charging.'),
('sitting_room','Plastic Chair','Everyday Nigerian plastic chair.',5000,'Basic','Lightweight and easy to replace.'),
('sitting_room','Two-Seater Sofa','Compact fabric sofa.',65000,'Standard','More comfort and fabric upholstery.'),
('sitting_room','Three-Seater Sofa','Large family sofa.',140000,'Premium','More seats and better cushioning.'),
('sitting_room','L-Shape Sofa','Modern L-shaped sectional.',350000,'Luxury','More seating and larger footprint.'),
('sitting_room','Designer Sectional','High-end imported-style sectional.',900000,'Elite','Premium upholstery, size and finish.'),
('toilet_bathroom','Plastic Bucket','Basic bathing bucket.',0,'Starter','Free starter essential.'),
('toilet_bathroom','Water Rubber','Rubber container for storing water.',0,'Starter','Free starter essential.'),
('toilet_bathroom','Water Storage Drum','Large plastic water drum.',18000,'Standard','Higher capacity for water storage.'),
('toilet_bathroom','Standing Shower','Modern shower set.',75000,'Premium','Better fittings and convenience.'),
('toilet_bathroom','Water Heater','Electric water heater.',160000,'Luxury','Hot-water convenience and capacity.'),
('toilet_bathroom','Smart Bathroom Suite','Premium toilet, vanity and shower package.',500000,'Elite','Complete coordinated bathroom finish.'),
('kitchen','Plastic Kitchen Stool','Simple kitchen stool.',4000,'Basic','Low-cost utility seating.'),
('kitchen','Gas Cooker','Two-burner gas cooker.',30000,'Standard','Basic cooking capability.'),
('kitchen','Four-Burner Cooker','Four-burner cooker with oven.',95000,'Premium','More burners plus oven.'),
('kitchen','Microwave Oven','Digital microwave oven.',130000,'Luxury','Fast cooking and reheating.'),
('kitchen','Large Double-Door Fridge','Large refrigerator/freezer.',450000,'Elite','Large capacity and separate freezer.'),
('dining','Dining Stool Set','Four simple dining stools.',25000,'Basic','Simple coordinated seating.'),
('dining','Four-Seater Dining Set','Table and four chairs.',85000,'Standard','Complete family dining set.'),
('dining','Six-Seater Dining Set','Six-seat wooden dining set.',180000,'Premium','More seats and stronger materials.'),
('dining','Eight-Seater Glass Set','Glass-top dining set for eight.',320000,'Luxury','Larger table and premium finish.'),
('dining','Executive Dining Suite','Designer dining table and eight padded chairs.',750000,'Elite','Premium materials and craftsmanship.'),
('gaming','Used Console','Entry-level used game console.',70000,'Basic','Older hardware but playable.'),
('gaming','Game Console','Current-generation console.',350000,'Premium','Faster hardware and modern games.'),
('gaming','Gaming TV','Large low-latency smart TV.',420000,'Luxury','Large screen and gaming response.'),
('gaming','Gaming PC','Performance gaming desktop.',800000,'Elite','High performance components.'),
('gaming','Ultimate Gaming Setup','PC, monitor, desk, chair and lighting.',1500000,'Legendary','Complete premium gaming room.'),
('fun','Bluetooth Speaker','Portable party speaker.',25000,'Basic','Small speaker for music.'),
('fun','Karaoke Machine','Karaoke speaker with microphones.',85000,'Standard','Adds group entertainment.'),
('fun','Projector','Home cinema projector.',180000,'Premium','Large-screen entertainment.'),
('fun','Home Cinema','Projector, screen and sound system.',550000,'Luxury','Immersive entertainment package.'),
('fun','Private Party Setup','Premium lights, sound and effects.',1200000,'Elite','Full home entertainment experience.'),
('pets','Pet Bed','Comfortable pet bed.',12000,'Basic','Simple pet comfort.'),
('pets','Pet Feeding Station','Raised bowls and storage.',25000,'Standard','Organized feeding setup.'),
('pets','Pet Play Pen','Indoor pet play area.',70000,'Premium','More room for a pet to play.'),
('pets','Pet House','Large indoor pet house.',180000,'Luxury','Bigger build and comfort.'),
('pets','Premium Pet Corner','Pet house, play area and grooming station.',450000,'Elite','Complete pet zone.'),
('electronics','Table Lamp','Small rechargeable lamp.',0,'Starter','Free starter essential.'),
('electronics','NEPA Rechargeable Light','Rechargeable emergency light for power cuts.',0,'Starter','Free starter essential.'),
('electronics','Standing Fan','Standing electric fan.',35000,'Standard','Better airflow for a room.'),
('electronics','Smart TV','43-inch smart television.',220000,'Premium','Streaming and larger screen.'),
('electronics','Inverter AC','Efficient inverter air conditioner.',500000,'Luxury','Cooling with inverter efficiency.'),
('electronics','Home Power System','Inverter, battery and control system.',1400000,'Elite','Backup power for several appliances.'),
('wall','Clothes Hanger','Simple clothes hanger.',0,'Starter','Free starter essential.'),
('wall','Wall Clock','Simple wall clock.',6000,'Basic','Basic timekeeping.'),
('wall','Framed Artwork','Decorative framed art.',20000,'Standard','Adds personality to walls.'),
('wall','LED Wall Panels','Decorative LED light panels.',70000,'Premium','Lighting effects and style.'),
('wall','Large Mirror','Full-length decorative mirror.',120000,'Luxury','Large reflective surface and finish.'),
('wall','Designer Feature Wall','Premium wall panel and lighting package.',350000,'Elite','Transforms an entire feature wall.'),
('decor','Small Rug','Small local-style floor rug.',8000,'Basic','Affordable floor decoration.'),
('decor','Large Rug','Large patterned rug.',45000,'Standard','Bigger coverage and thicker weave.'),
('decor','Curtains Set','Full window curtain set.',65000,'Premium','Better fabric and complete window coverage.'),
('decor','Decor Package','Vases, plants, cushions and ornaments.',150000,'Luxury','Coordinated room styling.'),
('decor','Luxury Interior Package','Full premium decor package.',700000,'Elite','Multiple coordinated statement pieces.')
ON CONFLICT (category,name) DO UPDATE SET description=excluded.description,price=excluded.price,tier=excluded.tier,value_reason=excluded.value_reason;

INSERT INTO public.houses(slug,name,property_type,neighborhood,zone,description,location_id,entry_rent,weekly_rent,napo_free,debtor_starter,map_x,map_y)
SELECT * FROM (VALUES
('debtor-room','Starter Room','One room','Ikorodu','Affordable Mainland','A simple first room with a local mat, bucket, water rubber, lamp, NEPA light and clothes hanger.','a1000000-0000-4000-8000-000000000002'::uuid,0,15000,false,true,18,74),
('yaba-self-contained','Yaba Self-Contained','One bedroom self-contained','Yaba','Urban Mainland','Compact self-contained flat close to the busy Mainland lifestyle.','a1000000-0000-4000-8000-000000000002'::uuid,250000,35000,false,false,34,40),
('surulere-two-bed','Surulere Two Bedroom','2 bedroom + dining','Surulere','Mid Mainland','Two bedrooms with a dining area for a growing household.','a1000000-0000-4000-8000-000000000001'::uuid,500000,150000,false,false,42,48),
('ikeja-apartment','Ikeja Apartment','Apartment','Ikeja','Premium Mainland','A more polished apartment with better access to business districts. Napo Babies receive this home without entry rent or weekly rent.','a1000000-0000-4000-8000-000000000001'::uuid,700000,300000,true,false,56,25),
('lekki-phase1-flat','Lekki Phase 1 Flat','2 bedroom apartment','Lekki Phase 1','Premium Island','Modern Island living with higher prestige, convenience and furnishing potential.','a1000000-0000-4000-8000-000000000006'::uuid,1200000,450000,false,false,78,32),
('victoria-island-suite','Victoria Island Suite','Luxury apartment','Victoria Island','Luxury Island','Premium business-district apartment for players with serious income.','a1000000-0000-4000-8000-000000000006'::uuid,2500000,750000,false,false,84,18),
('ikoyi-luxury-residence','Ikoyi Luxury Residence','Luxury apartment','Ikoyi','Elite Island','High-end residence with elite location status and room for premium decor.','a1000000-0000-4000-8000-000000000006'::uuid,5000000,1200000,false,false,91,12),
('banana-island-penthouse','Banana Island Penthouse','Penthouse','Banana Island','Ultra Luxury Island','The prestige end-game home: huge space, premium location and expensive upkeep.','a1000000-0000-4000-8000-000000000006'::uuid,10000000,2500000,false,false,95,8)
) AS v(slug,name,property_type,neighborhood,zone,description,location_id,entry_rent,weekly_rent,napo_free,debtor_starter,map_x,map_y)
ON CONFLICT(slug) DO UPDATE SET name=excluded.name,property_type=excluded.property_type,neighborhood=excluded.neighborhood,zone=excluded.zone,description=excluded.description,entry_rent=excluded.entry_rent,weekly_rent=excluded.weekly_rent,napo_free=excluded.napo_free,debtor_starter=excluded.debtor_starter,map_x=excluded.map_x,map_y=excluded.map_y;

CREATE OR REPLACE FUNCTION public.ensure_starter_home()
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE v_player public.players; v_origin text; v_house uuid; v_home uuid; v_item uuid;
BEGIN
 SELECT p.* INTO v_player FROM public.players p WHERE p.user_id=auth.uid();
 IF v_player.id IS NULL THEN RAISE EXCEPTION 'Create a character first'; END IF;
 SELECT lo.slug INTO v_origin FROM public.player_life_origins plo JOIN public.life_origins lo ON lo.id=plo.origin_id WHERE plo.player_id=v_player.id;
 IF EXISTS(SELECT 1 FROM public.player_homes WHERE player_id=v_player.id AND is_primary=true) THEN RETURN; END IF;
 IF v_origin='debtor' THEN
   SELECT id INTO v_house FROM public.houses WHERE slug='debtor-room';
 ELSIF v_origin='napo-baby' THEN
   SELECT id INTO v_house FROM public.houses WHERE slug='ikeja-apartment';
 ELSE
   RETURN;
 END IF;
 INSERT INTO public.player_homes(player_id,house_id,rent_paid_until,free_reason)
 VALUES(v_player.id,v_house,now()+interval '7 days',CASE WHEN v_origin='napo-baby' THEN 'Napo Baby housing benefit' ELSE 'New Debtor starter home' END)
 RETURNING id INTO v_home;
 IF v_origin='debtor' THEN
   FOREACH v_item IN ARRAY ARRAY[
     (SELECT id FROM public.home_catalog WHERE name='Small Local Mat' LIMIT 1),
     (SELECT id FROM public.home_catalog WHERE name='Plastic Bucket' LIMIT 1),
     (SELECT id FROM public.home_catalog WHERE name='Water Rubber' LIMIT 1),
     (SELECT id FROM public.home_catalog WHERE name='NEPA Rechargeable Light' LIMIT 1),
     (SELECT id FROM public.home_catalog WHERE name='Clothes Hanger' LIMIT 1)
   ] LOOP
     IF v_item IS NOT NULL THEN INSERT INTO public.home_furniture(player_home_id,item_id) VALUES(v_home,v_item); END IF;
   END LOOP;
 END IF;
END;
$$;
GRANT EXECUTE ON FUNCTION public.ensure_starter_home() TO authenticated;

CREATE OR REPLACE FUNCTION public.rent_house(_house_id uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE v_player public.players; v_house public.houses; v_origin text; v_cost bigint; v_weekly bigint; v_home uuid; v_old_home uuid;
BEGIN
 SELECT * INTO v_player FROM public.players WHERE user_id=auth.uid() FOR UPDATE;
 SELECT * INTO v_house FROM public.houses WHERE id=_house_id;
 IF v_player.id IS NULL OR v_house.id IS NULL THEN RAISE EXCEPTION 'Player or house not found'; END IF;
 SELECT lo.slug INTO v_origin FROM public.player_life_origins plo JOIN public.life_origins lo ON lo.id=plo.origin_id WHERE plo.player_id=v_player.id;
 IF EXISTS(SELECT 1 FROM public.player_homes WHERE player_id=v_player.id AND house_id=_house_id) THEN
   UPDATE public.player_homes SET is_primary=false WHERE player_id=v_player.id;
   UPDATE public.player_homes SET is_primary=true WHERE player_id=v_player.id AND house_id=_house_id RETURNING id INTO v_home;
   RETURN jsonb_build_object('ok',true,'home_id',v_home,'entry_rent',0,'weekly_rent',CASE WHEN v_origin='napo-baby' AND v_house.napo_free THEN 0 ELSE v_house.weekly_rent END,'message','You moved back into a home you already rent.');
 END IF;
 v_cost:=v_house.entry_rent; v_weekly:=v_house.weekly_rent;
 IF v_house.napo_free AND v_origin='napo-baby' THEN v_cost:=0; v_weekly:=0; END IF;
 IF v_house.debtor_starter AND v_origin='debtor' THEN v_cost:=0; END IF;
 IF v_player.balance<v_cost THEN RAISE EXCEPTION 'You need % to rent this home',v_cost; END IF;
 SELECT id INTO v_old_home FROM public.player_homes WHERE player_id=v_player.id AND is_primary=true LIMIT 1;\n UPDATE public.player_homes SET is_primary=false WHERE player_id=v_player.id;
 IF v_cost>0 THEN UPDATE public.players SET balance=balance-v_cost,updated_at=now() WHERE id=v_player.id; END IF;
 INSERT INTO public.player_homes(player_id,house_id,rent_paid_until,free_reason)
 VALUES(v_player.id,_house_id,now()+interval '7 days',CASE WHEN v_origin='napo-baby' AND v_house.napo_free THEN 'Napo Baby housing benefit' WHEN v_house.debtor_starter AND v_origin='debtor' THEN 'New Debtor starter home' END)
 ON CONFLICT(player_id,house_id) DO UPDATE SET is_primary=true,rent_paid_until=excluded.rent_paid_until,free_reason=excluded.free_reason
 RETURNING id INTO v_home;
 IF v_old_home IS NOT NULL AND v_old_home<>v_home THEN
   UPDATE public.home_furniture SET player_home_id=v_home WHERE player_home_id=v_old_home;
 END IF;
 RETURN jsonb_build_object('ok',true,'home_id',v_home,'entry_rent',v_cost,'weekly_rent',v_weekly,'message','Home rented successfully.');
END;
$$;
GRANT EXECUTE ON FUNCTION public.rent_house(uuid) TO authenticated;

CREATE OR REPLACE FUNCTION public.buy_home_item(_home_id uuid,_item_id uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE v_player public.players; v_item public.home_catalog;
BEGIN
 SELECT p.* INTO v_player FROM public.players p WHERE p.user_id=auth.uid() FOR UPDATE;
 SELECT * INTO v_item FROM public.home_catalog WHERE id=_item_id;
 IF v_player.id IS NULL OR v_item.id IS NULL THEN RAISE EXCEPTION 'Player or item not found'; END IF;
 IF NOT EXISTS(SELECT 1 FROM public.player_homes WHERE id=_home_id AND player_id=v_player.id) THEN RAISE EXCEPTION 'You do not rent this home'; END IF;
 IF v_item.price=0 THEN RAISE EXCEPTION 'Starter item only'; END IF;
 IF v_player.balance<v_item.price THEN RAISE EXCEPTION 'Insufficient funds'; END IF;
 UPDATE public.players SET balance=balance-v_item.price,updated_at=now() WHERE id=v_player.id;
 INSERT INTO public.home_furniture(player_home_id,item_id,pos_x,pos_y) VALUES(_home_id,_item_id,50,50);
 RETURN jsonb_build_object('ok',true,'price',v_item.price);
END;
$$;
GRANT EXECUTE ON FUNCTION public.buy_home_item(uuid,uuid) TO authenticated;

CREATE OR REPLACE FUNCTION public.pay_weekly_rent()
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $
DECLARE v_player public.players; v_home public.player_homes; v_house public.houses; v_amount bigint;
BEGIN
 SELECT p.* INTO v_player FROM public.players p WHERE p.user_id=auth.uid() FOR UPDATE;
 SELECT ph INTO v_home FROM public.player_homes ph WHERE ph.player_id=v_player.id AND ph.is_primary=true LIMIT 1;\n SELECT h INTO v_house FROM public.houses h WHERE h.id=v_home.house_id;
 IF v_player.id IS NULL OR v_home.id IS NULL THEN RAISE EXCEPTION 'You do not have a primary home'; END IF;
 IF v_home.rent_paid_until IS NOT NULL AND v_home.rent_paid_until>now() THEN
   RETURN jsonb_build_object('paid',false,'amount',0,'paid_until',v_home.rent_paid_until,'message','Rent is already paid until '||to_char(v_home.rent_paid_until,'DD Mon YYYY HH24:MI'));
 END IF;
 IF v_home.free_reason LIKE '%Napo%' THEN
   UPDATE public.player_homes SET rent_paid_until=now()+interval '7 days' WHERE id=v_home.id;
   RETURN jsonb_build_object('paid',true,'amount',0,'paid_until',now()+interval '7 days','message','Napo Baby housing benefit covered this week.');
 END IF;
 v_amount:=v_house.weekly_rent;
 IF v_player.balance<v_amount THEN RETURN jsonb_build_object('paid',false,'amount',v_amount,'message','Insufficient funds for weekly rent.'); END IF;
 UPDATE public.players SET balance=balance-v_amount,updated_at=now() WHERE id=v_player.id;
 UPDATE public.player_homes SET rent_paid_until=now()+interval '7 days' WHERE id=v_home.id;
 RETURN jsonb_build_object('paid',true,'amount',v_amount,'paid_until',now()+interval '7 days','message','Weekly rent paid.');
END;
$;
GRANT EXECUTE ON FUNCTION public.pay_weekly_rent() TO authenticated;



CREATE OR REPLACE FUNCTION public.move_home_item(_furniture_id uuid,_pos_x numeric,_pos_y numeric,_rotation numeric DEFAULT 0)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
 UPDATE public.home_furniture hf SET pos_x=greatest(0,least(100,_pos_x)),pos_y=greatest(0,least(100,_pos_y)),rotation=_rotation
 WHERE hf.id=_furniture_id AND hf.player_home_id IN (
   SELECT ph.id FROM public.player_homes ph JOIN public.players p ON p.id=ph.player_id WHERE p.user_id=auth.uid()
 );
 IF NOT FOUND THEN RAISE EXCEPTION 'Furniture not found'; END IF;
 RETURN true;
END;
$$;
GRANT EXECUTE ON FUNCTION public.move_home_item(uuid,numeric,numeric,numeric) TO authenticated;

CREATE OR REPLACE FUNCTION public.update_character_style(_skin text,_hair_style text,_hair_color text,_shirt_color text,_outfit_style text)
RETURNS public.players LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE v_player public.players;
BEGIN
 IF _skin NOT IN ('deep','dark','brown','light_brown','fair') OR _hair_style NOT IN ('short','low_cut','fade','afro','braids','locs','long','ponytail') OR _hair_color NOT IN ('black','brown','dark_brown','blonde','red','burgundy') OR _outfit_style NOT IN ('casual','streetwear','native','smart','sport','party','polo','hoodie','jersey','senator','agbada','kaftan','bubu','ankara','gown','two_piece') THEN RAISE EXCEPTION 'Invalid character style'; END IF;
 UPDATE public.players SET skin_tone=_skin,hair_style=_hair_style,hair_color=_hair_color,shirt_color=left(_shirt_color,20),outfit_style=_outfit_style,updated_at=now() WHERE user_id=auth.uid() RETURNING * INTO v_player;
 IF NOT FOUND THEN RAISE EXCEPTION 'Character not found'; END IF;
 RETURN v_player;
END;
$$;
GRANT EXECUTE ON FUNCTION public.update_character_style(text,text,text,text,text) TO authenticated;

CREATE OR REPLACE FUNCTION public.travel_with_transport(_location_id uuid,_mode text,_speed_boost boolean DEFAULT false)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE v_player public.players; v_dest public.locations; v_origin public.locations; v_dist numeric; v_price bigint; v_eta int; v_car boolean;
BEGIN
 SELECT * INTO v_player FROM public.players WHERE user_id=auth.uid() FOR UPDATE;
 SELECT * INTO v_dest FROM public.locations WHERE id=_location_id;
 SELECT * INTO v_origin FROM public.locations WHERE id=v_player.location_id;
 IF v_player.id IS NULL OR v_dest.id IS NULL OR v_origin.id IS NULL THEN RAISE EXCEPTION 'Player or location not found'; END IF;
 IF v_player.location_id=_location_id THEN RETURN jsonb_build_object('price',0,'distance_km',0,'eta_seconds',0,'mode',_mode,'arrived',true); END IF;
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
$$;
GRANT EXECUTE ON FUNCTION public.travel_with_transport(uuid,text,boolean) TO authenticated;

-- One shared clubhouse: Obula, Dorime and Agbga Baller are hype tiers inside it.
WITH main AS (SELECT id FROM public.locations WHERE slug='obula-clubhouse')
UPDATE public.nightlife_actions SET location_id=(SELECT id FROM main) WHERE location_id IN (SELECT id FROM public.locations WHERE slug IN ('dorime-clubhouse','agba-baller-clubhouse'));
WITH main AS (SELECT id FROM public.locations WHERE slug='obula-clubhouse')
UPDATE public.city_npcs SET location_id=(SELECT id FROM main) WHERE location_id IN (SELECT id FROM public.locations WHERE slug IN ('dorime-clubhouse','agba-baller-clubhouse'));
UPDATE public.locations SET slug='clubhouse',name='The Clubhouse',description='One shared Lagos nightlife clubhouse. Obula, Dorime and Agbga Baller are money-spend hype tiers inside.',icon='music-2' WHERE slug='obula-clubhouse';
DELETE FROM public.locations WHERE slug IN ('dorime-clubhouse','agba-baller-clubhouse');

CREATE OR REPLACE FUNCTION public.nightlife_action(_action text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE
 v_player public.players; v_loc public.locations; v_amount bigint:=0; v_caption text; v_risk int:=0; v_case uuid; v_tier text:='none'; v_bottles int:=0;
BEGIN
 SELECT * INTO v_player FROM public.players WHERE user_id=auth.uid() FOR UPDATE;
 SELECT * INTO v_loc FROM public.locations WHERE id=v_player.location_id;
 IF v_player.id IS NULL OR v_loc.slug<>'clubhouse' THEN RAISE EXCEPTION 'Enter The Clubhouse first'; END IF;
 IF v_player.jail_until IS NOT NULL AND v_player.jail_until>now() THEN RAISE EXCEPTION 'You are in jail until %',v_player.jail_until; END IF;
 CASE _action
 WHEN 'dance' THEN v_caption:=v_player.display_name||' is dancing. The DJ is not slowing down.';
 WHEN 'spray-10000' THEN v_amount:=10000; v_tier:='MONEY SPRAY'; v_caption:='💸 '+v_player.display_name+' just sprayed ₦10,000! Notes are flying across the club — tap fast to catch the money!';
 WHEN 'spray-100000' THEN v_amount:=100000; v_tier:='HYPE MAN'; v_caption:='🔥 HYPE MAN: '+v_player.display_name+' is making it rain with ₦100,000! The whole clubhouse is watching!';
 WHEN 'spray-1000000' THEN v_amount:=1000000; v_tier:='RICH MAN'; v_caption:='👑 RICH MAN: '+v_player.display_name+' just dropped ₦1,000,000! The hype man is calling '+v_player.display_name+' the RICH MAN!';
 WHEN 'spray-3000000' THEN v_amount:=3000000; v_tier:='ODOGWU'; v_caption:='🚨 ODOGWU IS HERE! '+v_player.display_name+' just sprayed ₦3,000,000! The DJ turns it up and the money rain starts again!';
 WHEN 'spray-10000000' THEN v_amount:=10000000; v_tier:='MEGA HYPE'; v_caption:='✨💸 '+v_player.display_name+' JUST DROPPED ₦10,000,000! Lights flash faster, shiny particles reflect across the screen and the whole clubhouse erupts!';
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
   INSERT INTO public.efcc_cases(player_id,trigger,amount,status,note) VALUES(v_player.id,'unusually large clubhouse spending',v_amount,'watchlist','Your spending pattern has been flagged for review. This is a game-world suspicion, not a conviction.') RETURNING id INTO v_case;
 END IF;
 INSERT INTO public.nightlife_actions(player_id,location_id,action_type,amount,caption) VALUES(v_player.id,v_player.location_id,_action,v_amount,v_caption);
 RETURN jsonb_build_object('action',_action,'amount',v_amount,'caption',v_caption,'efcc_flagged',v_case IS NOT NULL,'efcc_case_id',v_case,'tier',v_tier,'bottles',v_bottles,'display_name',v_player.display_name);
END;
$$;
GRANT EXECUTE ON FUNCTION public.nightlife_action(text) TO authenticated;

CREATE OR REPLACE FUNCTION public.get_my_home()
RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
SELECT COALESCE(jsonb_build_object(
 'home',jsonb_build_object('id',ph.id,'house_id',h.id,'name',h.name,'property_type',h.property_type,'neighborhood',h.neighborhood,'zone',h.zone,'description',h.description,'entry_rent',h.entry_rent,'weekly_rent',CASE WHEN ph.free_reason LIKE '%Napo%' THEN 0 ELSE h.weekly_rent END,'rent_paid_until',ph.rent_paid_until,'free_reason',ph.free_reason),
 'items',(SELECT COALESCE(jsonb_agg(jsonb_build_object('id',hf.id,'item_id',hc.id,'name',hc.name,'category',hc.category,'price',hc.price,'tier',hc.tier,'reason',hc.value_reason,'x',hf.pos_x,'y',hf.pos_y,'rotation',hf.rotation,'description',hc.description) ORDER BY hc.category,hc.price), '[]'::jsonb) FROM public.home_furniture hf JOIN public.home_catalog hc ON hc.id=hf.item_id WHERE hf.player_home_id=ph.id)
), '{"home":null,"items":[]}'::jsonb)
FROM public.player_homes ph JOIN public.houses h ON h.id=ph.house_id JOIN public.players p ON p.id=ph.player_id
WHERE p.user_id=auth.uid() AND ph.is_primary=true LIMIT 1;
$$;
GRANT EXECUTE ON FUNCTION public.get_my_home() TO authenticated;
