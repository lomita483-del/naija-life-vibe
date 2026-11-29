update public.locations set name = replace(name, 'Michael City', 'Oasis City'), description = replace(replace(replace(description, 'MICHAEL CITY', 'OASIS CITY'), 'Michael City', 'Oasis City'), 'Michael Island Bridge', 'Oasis Island Bridge')
 where name ilike '%michael%' or description ilike '%michael%';
