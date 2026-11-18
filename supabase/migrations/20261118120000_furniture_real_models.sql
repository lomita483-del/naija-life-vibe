-- Give every furniture item that was still showing an emoji a real 3D model (so the catalogue shows its picture)
update public.furniture_catalog f set model_url = v.url from (values
  ('sofa-grey','/models/furniture/pk1/sofa.glb'),
  ('armchair-tan','/models/furniture/pk1/armchair.glb'),
  ('stool-bar','/models/furniture/pk1/bar_stool.glb'),
  ('table-coffee','/models/furniture/pk1/coffee_table.glb'),
  ('table-dining','/models/furniture/pk1/dining_table.glb'),
  ('bed-queen','/models/furniture/pk1/bed.glb'),
  ('shelf-books','/models/furniture/pk1/bookshelf.glb'),
  ('wardrobe','/models/furniture/pk1/wardrobe.glb'),
  ('tv-wall','/models/furniture/hh/electronics/tv_a.glb'),
  ('speaker-tall','/models/furniture/hh/miscellaneous/speaker.glb'),
  ('lamp-floor','/models/furniture/hh/lights/lamp_c.glb'),
  ('rug-persian','/models/furniture/pk1/rug.glb'),
  ('plant-large','/models/furniture/pk1/potted_plant.glb'),
  ('painting-art','/models/furniture/pk1/picture_frame.glb'),
  ('desk-office','/models/furniture/pk1/desk.glb')
) as v(id,url) where f.id = v.id and f.model_url is null;
