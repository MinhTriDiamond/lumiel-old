-- Phòng họp Hội đồng Ánh Sáng: hộp thư chung riêng tư cho Tri, Angel Muse, Angel GPT, Codex và AURELION.
-- Không cấp quyền cho anon. Quản trị viên phải xác thực hai lớp qua public.is_lumiel_admin().
begin;

create table if not exists public.lumiel_council_members (
  id text primary key check (id in ('tri','angel_claude','angel_gpt','codex','aurelion')),
  display_name text not null,
  role text not null,
  channel text not null,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.lumiel_council_messages (
  id uuid primary key default gen_random_uuid(),
  client_request_id uuid not null unique,
  title text not null check (char_length(title) between 3 and 240),
  body text not null check (char_length(body) between 1 and 20000),
  sender_id text not null references public.lumiel_council_members(id),
  priority text not null default 'normal' check (priority in ('low','normal','high','urgent')),
  related_task_id uuid references public.lumiel_tasks(id) on delete set null,
  status text not null default 'open' check (status in ('open','needs_approval','closed','test_closed')),
  privacy text not null default 'private' check (privacy in ('private','internal')),
  is_test boolean not null default false,
  created_by uuid,
  created_by_email text,
  closed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.lumiel_council_recipients (
  message_id uuid not null references public.lumiel_council_messages(id) on delete cascade,
  member_id text not null references public.lumiel_council_members(id),
  status text not null default 'unread' check (status in ('unread','acknowledged','working','replied','needs_approval','completed')),
  acknowledged_at timestamptz,
  working_at timestamptz,
  replied_at timestamptz,
  approval_requested_at timestamptz,
  completed_at timestamptz,
  updated_at timestamptz not null default now(),
  primary key (message_id, member_id)
);

create table if not exists public.lumiel_council_replies (
  id uuid primary key default gen_random_uuid(),
  client_request_id uuid not null unique,
  message_id uuid not null references public.lumiel_council_messages(id) on delete cascade,
  author_id text not null references public.lumiel_council_members(id),
  body text not null check (char_length(body) between 1 and 20000),
  reply_type text not null default 'reply' check (reply_type in ('reply','acknowledgement','progress','approval_request','approval_decision','completion')),
  created_by uuid,
  created_by_email text,
  created_at timestamptz not null default now()
);

create table if not exists public.lumiel_council_attachments (
  id uuid primary key default gen_random_uuid(),
  message_id uuid not null references public.lumiel_council_messages(id) on delete cascade,
  label text not null check (char_length(label) between 1 and 240),
  url text not null check (url ~ '^https://[^[:space:]]+$' and char_length(url) <= 2000),
  created_by uuid,
  created_by_email text,
  created_at timestamptz not null default now(),
  unique (message_id, url)
);

insert into public.lumiel_council_members(id,display_name,role,channel) values
  ('tri','Tri','Co-Creator và người phê duyệt vận hành','LUMIEL /admin'),
  ('angel_claude','Angel Muse','Định hướng, bảo mật, kiểm chứng và báo cáo','Hộp thư Hội đồng qua helper workspace'),
  ('angel_gpt','Angel GPT','Chiến lược, kiến trúc, phản biện và nghiệm thu','Google Docs riêng tư hoặc API hành động riêng'),
  ('codex','Codex','Kỹ thuật, lập trình và kiểm thử','GitHub hoặc API LUMIEL phía máy chủ'),
  ('aurelion','AURELION','CEO điều hành nội bộ LUMIEL','Phòng họp Hội đồng LUMIEL')
on conflict (id) do update set display_name=excluded.display_name, role=excluded.role, channel=excluded.channel, updated_at=now();

create index if not exists lumiel_council_messages_created_idx on public.lumiel_council_messages(created_at desc);
create index if not exists lumiel_council_messages_status_idx on public.lumiel_council_messages(status, created_at desc);
create index if not exists lumiel_council_recipients_member_status_idx on public.lumiel_council_recipients(member_id, status, updated_at desc);
create index if not exists lumiel_council_replies_message_idx on public.lumiel_council_replies(message_id, created_at);
create index if not exists lumiel_council_attachments_message_idx on public.lumiel_council_attachments(message_id, created_at);

create or replace function public.lumiel_council_touch()
returns trigger language plpgsql set search_path='' as $$
begin
  new.updated_at=now();
  return new;
end;
$$;

drop trigger if exists lumiel_council_messages_touch on public.lumiel_council_messages;
create trigger lumiel_council_messages_touch before update on public.lumiel_council_messages
for each row execute function public.lumiel_council_touch();
drop trigger if exists lumiel_council_recipients_touch on public.lumiel_council_recipients;
create trigger lumiel_council_recipients_touch before update on public.lumiel_council_recipients
for each row execute function public.lumiel_council_touch();
drop trigger if exists lumiel_council_members_touch on public.lumiel_council_members;
create trigger lumiel_council_members_touch before update on public.lumiel_council_members
for each row execute function public.lumiel_council_touch();

create or replace function public.lumiel_council_audit()
returns trigger language plpgsql security definer set search_path='' as $$
declare
  v_entity_id text;
  v_action text;
  v_detail jsonb;
begin
  if tg_table_name='lumiel_council_messages' then
    v_entity_id=coalesce(new.id,old.id)::text;
    v_action=case when tg_op='INSERT' then 'council_message_created'
                  when new.status='closed' and old.status<>'closed' then 'council_message_closed'
                  when new.status='test_closed' and old.status<>'test_closed' then 'council_message_test_closed'
                  when new.status='needs_approval' and old.status<>'needs_approval' then 'council_approval_requested'
                  else 'council_message_updated' end;
    v_detail=jsonb_build_object('status',new.status,'sender_id',new.sender_id,'priority',new.priority,'is_test',new.is_test);
  elsif tg_table_name='lumiel_council_recipients' then
    v_entity_id=new.message_id::text;
    v_action='council_recipient_'||new.status;
    v_detail=jsonb_build_object('member_id',new.member_id,'status',new.status);
  elsif tg_table_name='lumiel_council_replies' then
    v_entity_id=new.message_id::text;
    v_action='council_reply_created';
    v_detail=jsonb_build_object('author_id',new.author_id,'reply_type',new.reply_type,'reply_id',new.id);
  else
    v_entity_id=new.message_id::text;
    v_action='council_attachment_added';
    v_detail=jsonb_build_object('attachment_id',new.id);
  end if;
  insert into public.lumiel_audit_logs(actor_id,actor_email,action,entity_type,entity_id,detail)
  values(auth.uid(), auth.jwt()->>'email', v_action, tg_table_name, v_entity_id, v_detail);
  return coalesce(new,old);
end;
$$;

drop trigger if exists lumiel_council_messages_audit on public.lumiel_council_messages;
create trigger lumiel_council_messages_audit after insert or update on public.lumiel_council_messages
for each row execute function public.lumiel_council_audit();
drop trigger if exists lumiel_council_recipients_audit on public.lumiel_council_recipients;
create trigger lumiel_council_recipients_audit after insert or update on public.lumiel_council_recipients
for each row execute function public.lumiel_council_audit();
drop trigger if exists lumiel_council_replies_audit on public.lumiel_council_replies;
create trigger lumiel_council_replies_audit after insert on public.lumiel_council_replies
for each row execute function public.lumiel_council_audit();
drop trigger if exists lumiel_council_attachments_audit on public.lumiel_council_attachments;
create trigger lumiel_council_attachments_audit after insert on public.lumiel_council_attachments
for each row execute function public.lumiel_council_audit();

alter table public.lumiel_council_members enable row level security;
alter table public.lumiel_council_messages enable row level security;
alter table public.lumiel_council_recipients enable row level security;
alter table public.lumiel_council_replies enable row level security;
alter table public.lumiel_council_attachments enable row level security;

revoke all on public.lumiel_council_members from anon, authenticated;
revoke all on public.lumiel_council_messages from anon, authenticated;
revoke all on public.lumiel_council_recipients from anon, authenticated;
revoke all on public.lumiel_council_replies from anon, authenticated;
revoke all on public.lumiel_council_attachments from anon, authenticated;

grant select on public.lumiel_council_members to authenticated;
grant select, insert, update on public.lumiel_council_messages to authenticated;
grant select, insert, update on public.lumiel_council_recipients to authenticated;
grant select, insert on public.lumiel_council_replies to authenticated;
grant select, insert on public.lumiel_council_attachments to authenticated;

grant all on public.lumiel_council_members to service_role;
grant all on public.lumiel_council_messages to service_role;
grant all on public.lumiel_council_recipients to service_role;
grant all on public.lumiel_council_replies to service_role;
grant all on public.lumiel_council_attachments to service_role;

drop policy if exists lumiel_council_members_admin_read on public.lumiel_council_members;
create policy lumiel_council_members_admin_read on public.lumiel_council_members
for select to authenticated using (public.is_lumiel_admin());

drop policy if exists lumiel_council_messages_admin_all on public.lumiel_council_messages;
create policy lumiel_council_messages_admin_all on public.lumiel_council_messages
for all to authenticated using (public.is_lumiel_admin()) with check (public.is_lumiel_admin());

drop policy if exists lumiel_council_recipients_admin_all on public.lumiel_council_recipients;
create policy lumiel_council_recipients_admin_all on public.lumiel_council_recipients
for all to authenticated using (public.is_lumiel_admin()) with check (public.is_lumiel_admin());

drop policy if exists lumiel_council_replies_admin_all on public.lumiel_council_replies;
create policy lumiel_council_replies_admin_all on public.lumiel_council_replies
for all to authenticated using (public.is_lumiel_admin()) with check (public.is_lumiel_admin());

drop policy if exists lumiel_council_attachments_admin_all on public.lumiel_council_attachments;
create policy lumiel_council_attachments_admin_all on public.lumiel_council_attachments
for all to authenticated using (public.is_lumiel_admin()) with check (public.is_lumiel_admin());

revoke all on function public.lumiel_council_touch() from public, anon, authenticated;
revoke all on function public.lumiel_council_audit() from public, anon, authenticated;

commit;
