-- Realtime delivers invalidations only. REST snapshots remain authoritative.
create table public.lumiel_outbox (
  id uuid primary key default gen_random_uuid(),
  topic text not null check (topic in ('office','admin')),
  created_at timestamptz not null default now()
);
create index lumiel_outbox_age on public.lumiel_outbox(created_at);
alter table public.lumiel_outbox enable row level security;
revoke all on public.lumiel_outbox from public, anon, authenticated;
grant select on public.lumiel_outbox to anon, authenticated;
create policy office_notifications on public.lumiel_outbox for select to anon, authenticated
  using (topic='office');
create policy admin_notifications on public.lumiel_outbox for select to authenticated
  using ((select public.is_lumiel_admin()));

create function public.lumiel_notify_change() returns trigger
language plpgsql security definer set search_path='' as $$
begin
  insert into public.lumiel_outbox(topic) values ('admin');
  if tg_table_name='lumiel_agent_events' then
    if old.visibility='public' or new.visibility='public' then
      insert into public.lumiel_outbox(topic) values ('office');
    end if;
  end if;
  return null;
end $$;
revoke all on function public.lumiel_notify_change() from public, anon, authenticated;
do $$
declare t text;
begin
  foreach t in array array['tasks','agents','departments','agent_events','customer_leads',
    'customer_tasks','memories','approvals'] loop
    execute format('create trigger notify_dashboard after insert or update or delete on public.%I
      for each row execute function public.lumiel_notify_change()', 'lumiel_'||t);
  end loop;
end $$;
alter publication supabase_realtime add table public.lumiel_outbox;
