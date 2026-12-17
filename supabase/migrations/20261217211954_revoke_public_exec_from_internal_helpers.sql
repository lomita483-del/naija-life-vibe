-- Revoke client execution from internal SECURITY DEFINER helpers.
-- Keep helpers callable by their owner; preserve functions referenced by RLS policies
-- or non-definer callers so existing authorization paths continue to work.
do $$
declare
  r record;
begin
  for r in
    select p.oid, p.proname, n.nspname
    from pg_proc p
    join pg_namespace n on n.oid=p.pronamespace
    where n.nspname='public'
      and p.prosecdef
      and p.proname like '\\_%' escape '\\'
      and (
        has_function_privilege('anon',p.oid,'EXECUTE')
        or has_function_privilege('authenticated',p.oid,'EXECUTE')
      )
      and not exists (
        select 1 from pg_policy pol
        where coalesce(pg_get_expr(pol.polqual,pol.polrelid),'') ilike '%'||p.proname||'%'
           or coalesce(pg_get_expr(pol.polwithcheck,pol.polrelid),'') ilike '%'||p.proname||'%'
      )
      and not exists (
        select 1
        from pg_proc caller
        join pg_namespace cn on cn.oid=caller.pronamespace
        where cn.nspname='public'
          and caller.oid<>p.oid
          and not caller.prosecdef
          and pg_get_functiondef(caller.oid) ilike '%'||p.proname||'(%'
      )
  loop
    execute format('revoke execute on function %I.%s from public, anon, authenticated',r.nspname,r.oid::regprocedure);
  end loop;
end
$$;
