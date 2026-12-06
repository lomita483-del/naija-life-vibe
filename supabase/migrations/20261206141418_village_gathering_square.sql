UPDATE public.locations
SET name='Village Gathering',
    icon='🌳',
    activity_config=COALESCE(activity_config,'{}'::jsonb) || jsonb_build_object('buildingType','park','spawnPoint',true)
WHERE slug='village-community-hall';