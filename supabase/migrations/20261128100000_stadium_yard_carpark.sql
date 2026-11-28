-- Stadium gets a real yard (stadium road moved 14 m north, plot enlarged); the old Central Car Park becomes the Stadium Car Park.
update public.locations set map_x=63.02, map_y=22.43, updated_at=now() where slug='michael-stadium' and city_id='michael_city';
update public.locations set name='Stadium Car Park', description='Car park for Michael City Stadium, just south of the stadium road.', map_x=58.25, map_y=32.58, updated_at=now() where slug='michael-central-carpark';
