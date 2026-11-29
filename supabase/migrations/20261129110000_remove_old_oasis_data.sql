-- Remove the old Oasis City world (its locations, NPCs, admin edits and map marks). The surviving city (internal id michael_city) takes the name OASIS CITY in the app.
-- Catalogue houses that pointed at old Oasis locations are kept and moved to the Residential Area.
update public.houses set location_id = (select id from public.locations where slug = 'michael-residential-area')
 where location_id in (select id from public.locations where coalesce(city_id,'oasis') <> 'michael_city');
delete from public.city_transport_bookings where destination_location_id in (select id from public.locations where coalesce(city_id,'oasis') <> 'michael_city')
   or origin_location_id in (select id from public.locations where coalesce(city_id,'oasis') <> 'michael_city');
delete from public.crime_incidents where location_id in (select id from public.locations where coalesce(city_id,'oasis') <> 'michael_city');
delete from public.city_edits where city = 'oasis';
delete from public.map_marks where city_id = 'oasis';
delete from public.locations where coalesce(city_id,'oasis') <> 'michael_city';
