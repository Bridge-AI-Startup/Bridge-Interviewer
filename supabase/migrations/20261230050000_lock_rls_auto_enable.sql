-- Supabase adds public.rls_auto_enable() to hosted projects: an event trigger
-- function that turns row level security on for every new table. Postgres lets
-- everyone run a new function, so the public Data API could call it
-- (/rest/v1/rpc/rls_auto_enable). The trigger doesn't need that permission.
-- A local database has no such function, so this does nothing there.
do $$
begin
  if to_regprocedure('public.rls_auto_enable()') is not null then
    revoke execute on function public.rls_auto_enable() from public;
    if exists (select 1 from pg_roles where rolname = 'anon') then
      revoke execute on function public.rls_auto_enable() from anon, authenticated;
    end if;
  end if;
end $$;
