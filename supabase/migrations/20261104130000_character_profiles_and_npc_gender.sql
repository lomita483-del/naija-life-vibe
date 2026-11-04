alter table public.city_npcs add column if not exists gender text not null default 'male';
update public.city_npcs set gender=case when mod(abs(hashtext(id::text)),2)=0 then 'female' else 'male' end where gender='male';

create table if not exists public.lagos_character_slots(
 id uuid primary key default gen_random_uuid(),
 player_id uuid not null references public.players(id) on delete cascade,
 slot_no smallint not null check(slot_no between 1 and 3),
 display_name text not null,
 gender text not null check(gender in ('male','female')),
 skin_tone text not null default 'brown',
 hair_style text not null default 'short',
 hair_color text not null default 'black',
 shirt_color text not null default 'white',
 outfit_style text not null default 'casual',
 updated_at timestamptz not null default now(),
 unique(player_id,slot_no)
);
alter table public.lagos_character_slots enable row level security;
drop policy if exists "Players read their own character slots" on public.lagos_character_slots;
create policy "Players read their own character slots" on public.lagos_character_slots for select to authenticated
using(player_id in (select p.id from public.players p where p.user_id=(select auth.uid())));
revoke all on public.lagos_character_slots from anon,authenticated;

create or replace function public.lagos_character_slot(
 _action text,_slot smallint,_display_name text default null,_gender text default null,
 _skin_tone text default null,_hair_style text default null,_hair_color text default null,
 _shirt_color text default null,_outfit_style text default null
) returns jsonb language plpgsql security definer set search_path=''
as $$
declare v_player public.players; v_slot public.lagos_character_slots;
begin
 if auth.uid() is null then raise exception 'Sign in to manage characters.'; end if;
 select * into v_player from public.players where user_id=(select auth.uid()) for update;
 if not found then raise exception 'Player profile not found.'; end if;
 if _slot not between 1 and 3 then raise exception 'Choose character slot 1, 2 or 3.'; end if;
 if _action='save' then
  insert into public.lagos_character_slots(player_id,slot_no,display_name,gender,skin_tone,hair_style,hair_color,shirt_color,outfit_style)
  values(v_player.id,_slot,coalesce(nullif(trim(_display_name),''),v_player.display_name),
   coalesce(_gender,v_player.gender),coalesce(_skin_tone,v_player.skin_tone),coalesce(_hair_style,v_player.hair_style),
   coalesce(_hair_color,v_player.hair_color),coalesce(_shirt_color,v_player.shirt_color),coalesce(_outfit_style,v_player.outfit_style))
  on conflict(player_id,slot_no) do update set display_name=excluded.display_name,gender=excluded.gender,
   skin_tone=excluded.skin_tone,hair_style=excluded.hair_style,hair_color=excluded.hair_color,
   shirt_color=excluded.shirt_color,outfit_style=excluded.outfit_style,updated_at=now()
  returning * into v_slot;
 elsif _action='load' then
  select * into v_slot from public.lagos_character_slots where player_id=v_player.id and slot_no=_slot;
  if not found then raise exception 'This character slot is empty. Save a look into it first.'; end if;
  update public.players set display_name=v_slot.display_name,gender=v_slot.gender,skin_tone=v_slot.skin_tone,
   hair_style=v_slot.hair_style,hair_color=v_slot.hair_color,shirt_color=v_slot.shirt_color,
   outfit_style=v_slot.outfit_style,updated_at=now() where id=v_player.id;
 else raise exception 'Unsupported character action.'; end if;
 return jsonb_build_object('slot',_slot,'action',_action,'display_name',coalesce(v_slot.display_name,v_player.display_name),
  'gender',coalesce(v_slot.gender,v_player.gender),'skin_tone',coalesce(v_slot.skin_tone,v_player.skin_tone),
  'hair_style',coalesce(v_slot.hair_style,v_player.hair_style),'hair_color',coalesce(v_slot.hair_color,v_player.hair_color),
  'shirt_color',coalesce(v_slot.shirt_color,v_player.shirt_color),'outfit_style',coalesce(v_slot.outfit_style,v_player.outfit_style));
end $$;
revoke all on function public.lagos_character_slot(text,smallint,text,text,text,text,text,text,text) from public,anon;
grant execute on function public.lagos_character_slot(text,smallint,text,text,text,text,text,text,text) to authenticated;

create or replace function public.lagos_return_home()
returns jsonb language plpgsql security definer set search_path=''
as $$
declare v_player_id uuid; v_location_id uuid; v_location_name text;
begin
 if auth.uid() is null then raise exception 'Sign in to return home.'; end if;
 select p.id into v_player_id from public.players p where p.user_id=(select auth.uid()) for update;
 if v_player_id is null then raise exception 'Player profile not found.'; end if;
 perform public.ensure_starter_home();
 select h.location_id,l.name into v_location_id,v_location_name
 from public.player_homes ph join public.houses h on h.id=ph.house_id
 left join public.locations l on l.id=h.location_id
 where ph.player_id=v_player_id and ph.is_primary
 order by ph.created_at desc limit 1;
 if v_location_id is null then raise exception 'Your home does not have a world location yet.'; end if;
 update public.players set location_id=v_location_id,updated_at=now() where id=v_player_id;
 return jsonb_build_object('location_id',v_location_id,'location_name',coalesce(v_location_name,'Residential Area'));
end $$;
revoke all on function public.lagos_return_home() from public,anon;
grant execute on function public.lagos_return_home() to authenticated;
grant select on public.lagos_character_slots to authenticated;
create unique index if not exists city_npcs_name_location_uidx on public.city_npcs(name,location_id);

insert into public.city_npcs(name,role,location_id,personality,avatar,gender) values
('Amara Okafor','Cafe owner','a1000000-0000-4000-8000-000000000001','warm and ambitious','female','female'),
('Tobi Adebayo','Security officer','a1000000-0000-4000-8000-000000000001','observant','male','male'),
('Zainab Bello','Boutique attendant','a1000000-0000-4000-8000-000000000003','confident and stylish','female','female'),
('Kemi Adeyemi','Market trader','a1000000-0000-4000-8000-000000000003','sharp and friendly','female','female'),
('Ngozi Eze','Dispatch rider','a1000000-0000-4000-8000-000000000004','energetic','female','female'),
('Chinedu Obi','Bus conductor','a1000000-0000-4000-8000-000000000004','loud but helpful','male','male'),
('Bisi Lawal','Beach vendor','a1000000-0000-4000-8000-000000000005','cheerful','female','female'),
('Ifeoma Nwosu','Nurse','a1000000-0000-4000-8000-000000000007','calm and caring','female','female'),
('Aisha Musa','Receptionist','a1000000-0000-4000-8000-000000000009','professional','female','female'),
('Damilola James','Gym trainer','1394862a-15fb-4ddf-86e0-a760ffdfb5be','motivational','female','female'),
('Sade Williams','Football coach','3e8d2330-650d-4954-8eae-e896122215a5','competitive','female','female'),
('Adaora Nnamdi','Club host','a1000000-0000-4000-8000-000000000010','outgoing','female','female'),
('Mariam Yusuf','Club DJ','a1000000-0000-4000-8000-000000000010','creative','female','female'),
('Tunde Bakare','Residential neighbour','a1000000-0000-4000-8000-000000000002','easygoing','male','male'),
('Folake Akin','Residential neighbour','a1000000-0000-4000-8000-000000000002','helpful and social','female','female'),
('Nneka Umeh','Creative director','93cba4ae-a07e-44ab-afdc-f58f67b65ee6','artistic','female','female'),
('Bola Martins','Resident','149b4127-8c96-4d9f-aefc-04d91a1a0851','friendly','female','female'),
('Chioma Nwankwo','Business owner','98f76c60-fa76-4c44-9c52-76249a487a66','ambitious','female','female')
on conflict(name,location_id) do nothing;

create or replace function public.ensure_starter_home()
returns void language plpgsql security definer set search_path='public'
as $$
declare v_player public.players; v_origin text; v_house uuid; v_home uuid; v_item uuid;
begin
 select p.* into v_player from public.players p where p.user_id=auth.uid();
 if v_player.id is null then raise exception 'Create a character first'; end if;
 select lo.slug into v_origin from public.player_life_origins plo
 join public.life_origins lo on lo.id=plo.origin_id where plo.player_id=v_player.id;
 if exists(select 1 from public.player_homes where player_id=v_player.id and is_primary=true) then return; end if;
 if v_origin='debtor' then select id into v_house from public.houses where slug='debtor-room';
 elsif v_origin='napo-baby' then select id into v_house from public.houses where slug='ikeja-apartment';
 elsif v_origin='family-home' then select id into v_house from public.houses where slug='surulere-two-bed';
 else select id into v_house from public.houses where slug='yaba-self-contained';
 end if;
 if v_house is null then raise exception 'No starter home is configured for this life origin.'; end if;
 insert into public.player_homes(player_id,house_id,rent_paid_until,free_reason)
 values(v_player.id,v_house,now()+interval '7 days',
  case when v_origin='napo-baby' then 'Napo Baby housing benefit'
       when v_origin='debtor' then 'New Debtor starter home'
       else 'Starter home assignment' end)
 returning id into v_home;
 if v_origin='debtor' then
  foreach v_item in array array[
   (select id from public.home_catalog where name='Small Local Mat' limit 1),
   (select id from public.home_catalog where name='Plastic Bucket' limit 1),
   (select id from public.home_catalog where name='Water Rubber' limit 1),
   (select id from public.home_catalog where name='NEPA Rechargeable Light' limit 1),
   (select id from public.home_catalog where name='Clothes Hanger' limit 1)
  ] loop
   if v_item is not null then insert into public.home_furniture(player_home_id,item_id) values(v_home,v_item); end if;
  end loop;
 end if;
end $$;
revoke all on function public.ensure_starter_home() from public,anon;
grant execute on function public.ensure_starter_home() to authenticated;