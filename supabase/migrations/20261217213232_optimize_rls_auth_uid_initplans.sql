-- Evaluate auth.uid() once per statement in row-level security expressions.
-- This is a semantics-preserving optimization recommended by Supabase advisors.
do $$
declare
  r record;
  stmt text;
  using_expr text;
  check_expr text;
begin
  for r in
    select n.nspname,c.relname,p.polname,
           pg_get_expr(p.polqual,p.polrelid) as using_expr,
           pg_get_expr(p.polwithcheck,p.polrelid) as check_expr
    from pg_policy p
    join pg_class c on c.oid=p.polrelid
    join pg_namespace n on n.oid=c.relnamespace
    where n.nspname='public'
      and (
        coalesce(pg_get_expr(p.polqual,p.polrelid),'') like '%auth.uid()%'
        or coalesce(pg_get_expr(p.polwithcheck,p.polrelid),'') like '%auth.uid()%'
      )
      and coalesce(pg_get_expr(p.polqual,p.polrelid),'') not like '%SELECT auth.uid()%'
      and coalesce(pg_get_expr(p.polwithcheck,p.polrelid),'') not like '%SELECT auth.uid()%'
  loop
    using_expr := replace(r.using_expr,'auth.uid()','(select auth.uid())');
    check_expr := replace(r.check_expr,'auth.uid()','(select auth.uid())');
    stmt := format('alter policy %I on %I.%I',r.polname,r.nspname,r.relname);
    if r.using_expr is not null then stmt := stmt || format(' using (%s)',using_expr); end if;
    if r.check_expr is not null then stmt := stmt || format(' with check (%s)',check_expr); end if;
    execute stmt;
  end loop;
end
$$;
