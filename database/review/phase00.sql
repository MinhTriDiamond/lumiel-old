-- Review candidate only. Run in isolated staging after baseline reconciliation.
-- Populate user_id separately with a verified, enrolled operator before cutover.
begin;
alter table public.lumiel_admin_users add column user_id uuid unique references auth.users(id);

create or replace function public.is_lumiel_admin() returns boolean
language sql stable security definer set search_path = ''
as $$
  select coalesce(auth.jwt()->>'aal' = 'aal2', false)
    and exists(select 1 from public.lumiel_admin_users
               where user_id = auth.uid() and role = 'admin')
$$;
revoke all on function public.is_lumiel_admin() from public;
grant execute on function public.is_lumiel_admin() to anon, authenticated;

-- Separate browser readiness check prevents mixing this UI with the old backend.
create function public.lumiel_admin_ready() returns boolean
language sql stable security invoker set search_path = ''
as $$ select public.is_lumiel_admin() $$;
revoke all on function public.lumiel_admin_ready() from public, anon;
grant execute on function public.lumiel_admin_ready() to authenticated;

create function public.lumiel_record_change() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  insert into public.lumiel_audit_logs(actor_id, action, entity_type, entity_id)
  values (auth.uid(),tg_op,tg_table_name,
    coalesce(to_jsonb(new)->>'id',to_jsonb(old)->>'id',to_jsonb(new)->>'user_id',to_jsonb(old)->>'user_id'));
  return null;
end $$;
revoke all on function public.lumiel_record_change() from public, anon, authenticated;

do $$
declare t text;
begin
  foreach t in array array['admin_users','departments','agents','partner_companies',
    'customer_leads','customer_tasks','task_assignments','memories','approvals',
    'audit_logs','agent_events','tasks'] loop
    t := 'lumiel_' || t;
    execute format('revoke all on public.%I from public, anon, authenticated', t);
    execute format('alter table public.%I enable row level security', t);
    if t <> 'lumiel_audit_logs' then
      execute format('create trigger record_change after insert or update or delete on public.%I
        for each row execute function public.lumiel_record_change()', t);
    end if;
  end loop;
end $$;

grant select on public.lumiel_agents, public.lumiel_departments to anon, authenticated;
grant insert(lead_type,name,contact_name,contact_email,service,goal,budget_text,status,visibility)
  on public.lumiel_customer_leads to anon,authenticated;
grant select on public.lumiel_customer_leads,public.lumiel_customer_tasks,public.lumiel_memories,
  public.lumiel_approvals,public.lumiel_tasks,public.lumiel_agent_events to authenticated;
grant insert on public.lumiel_tasks,public.lumiel_agent_events to authenticated;
grant update(status,updated_at) on public.lumiel_tasks to authenticated;

drop policy lumiel_audit_logs_admin_all on public.lumiel_audit_logs;
create policy audit_read on public.lumiel_audit_logs for select to authenticated using(public.is_lumiel_admin());
grant select on public.lumiel_audit_logs to authenticated;

-- Keep base rows inaccessible to guests. Publish only the listed fields.
create or replace view public.lumiel_agent_events_public with (security_barrier=true) as
select id,event_type,agent_name,department_code,from_room,to_room,title_public,
       presence_status,status,starts_at,ends_at
from public.lumiel_agent_events where visibility='public';
revoke all on public.lumiel_agent_events_public from public,anon,authenticated;
grant select on public.lumiel_agent_events_public to anon,authenticated;
-- Proposed secondary quota only. Network-level throttling belongs at ingress.
create function public.lumiel_limit_intake() returns trigger
language plpgsql security definer set search_path = ''
as $$
declare contact text := lower(btrim(new.contact_email));
begin
  perform pg_advisory_xact_lock(hashtextextended(contact, 0));
  if (select count(*) from public.lumiel_customer_leads
      where lower(btrim(contact_email))=contact and created_at >= now()-interval '1 hour') >= 5 then
    raise exception 'Intake limit reached' using errcode='PT429';
  end if;
  return new;
end $$;
revoke all on function public.lumiel_limit_intake() from public,anon,authenticated;
create index lumiel_intake_window on public.lumiel_customer_leads(lower(btrim(contact_email)),created_at);
create trigger limit_intake before insert on public.lumiel_customer_leads
for each row execute function public.lumiel_limit_intake();
commit;
