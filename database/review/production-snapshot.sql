-- One-time in-project checkpoint, never expose this schema via the Data API.
create schema lumiel_pre_phase00;
revoke all on schema lumiel_pre_phase00 from public, anon, authenticated, service_role;
do $$
declare t text; n integer := 0;
begin
  for t in select relname from pg_class where relnamespace='public'::regnamespace
    and relkind='r' and left(relname,7)='lumiel_' order by relname loop
    execute format('lock table public.%I in share mode',t);
    execute format('create table lumiel_pre_phase00.%I as table public.%I',t,t);
    n := n+1;
  end loop;
  if n<>12 then raise exception 'Unexpected table count'; end if;
end $$;
create table lumiel_pre_phase00.policies as select * from pg_policies where schemaname='public';
create table lumiel_pre_phase00.grants as select * from information_schema.table_privileges where table_schema='public';
create table lumiel_pre_phase00.definitions as
select pg_get_functiondef('public.is_lumiel_admin()'::regprocedure) as admin_function,
pg_get_viewdef('public.lumiel_agent_events_public'::regclass) as events_view, now() as captured_at;
revoke all on all tables in schema lumiel_pre_phase00 from public, anon, authenticated, service_role;
