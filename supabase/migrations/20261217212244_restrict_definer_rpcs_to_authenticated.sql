-- Restrict SECURITY DEFINER RPCs to authenticated players/admins by default.
-- Preserve the small pre-authentication allowlist used by account recovery,
-- username validation and the public web-release/time checks.
do $$
declare
  r record;
begin
  for r in
    select p.oid,n.nspname
    from pg_proc p
    join pg_namespace n on n.oid=p.pronamespace
    where n.nspname='public'
      and p.prosecdef
      and has_function_privilege('anon',p.oid,'EXECUTE')
      and p.proname not in (
        'app_release_latest',
        'username_available',
        'resolve_login_email',
        'verify_recovery_email',
        'server_time'
      )
  loop
    execute format('revoke execute on function %I.%s from public, anon',r.nspname,r.oid::regprocedure);
    execute format('grant execute on function %I.%s to authenticated',r.nspname,r.oid::regprocedure);
  end loop;
end
$$;
