-- Allow players to sleep whenever they choose; sleeping always restores energy.
-- The existing activity timer still controls when the recovery can be claimed.
do $migration$
declare
  definition text;
  updated_definition text;
begin
  select pg_get_functiondef(p.oid)
    into definition
  from pg_proc p
  join pg_namespace n on n.oid = p.pronamespace
  where n.nspname = 'public'
    and p.proname = 'lagos_hustle_action';

  if definition is null then
    raise exception 'lagos_hustle_action function was not found';
  end if;

  updated_definition := replace(
    definition,
    'if s.energy>35 then raise exception ''You are not tired enough to sleep yet.'';end if;',
    ''
  );

  if updated_definition = definition then
    -- Some deployments may already have removed the restriction.
    if position('You are not tired enough to sleep yet.' in definition) > 0 then
      raise exception 'Sleep restriction was found but could not be safely patched';
    end if;
    return;
  end if;

  execute updated_definition;
end
$migration$;
