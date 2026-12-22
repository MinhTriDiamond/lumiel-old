-- Yêu cầu khách LUMIEL: ghi nhận tức thì, riêng tư, chống spam và truy vết trạng thái.
-- Khách chỉ gọi hàm gửi yêu cầu, không có quyền đọc, sửa hoặc xóa bảng.
begin;

create extension if not exists pgcrypto;

create table if not exists public.lumiel_customer_requests (
  id uuid primary key default gen_random_uuid(),
  request_code text not null unique check (request_code ~ '^LUM-[0-9]{8}-[A-Z0-9]{6}$'),
  customer_name text not null check (char_length(btrim(customer_name)) between 2 and 160),
  contact_type text not null check (contact_type in ('email','phone','telegram')),
  contact_value text not null check (char_length(btrim(contact_value)) between 3 and 200),
  contact_hash text not null check (char_length(contact_hash) = 64),
  need_type text not null check (need_type in ('facebook_care','content_media','infographic','presentation','ai_agent','platform_operations','member_care','other')),
  content text not null check (char_length(btrim(content)) between 5 and 3000),
  preferred_language text not null default 'vi' check (preferred_language in ('vi','en')),
  consent_to_contact boolean not null check (consent_to_contact = true),
  status text not null default 'new' check (status in ('new','processing','waiting_tri_approval','replied','completed','test_closed')),
  department_code text check (department_code is null or department_code ~ '^(0[1-9]|1[0-3])$'),
  draft_reply text check (draft_reply is null or char_length(draft_reply) <= 5000),
  internal_note text check (internal_note is null or char_length(internal_note) <= 3000),
  task_id uuid references public.lumiel_tasks(id) on delete set null,
  is_test boolean not null default false,
  reported_at timestamptz,
  processing_at timestamptz,
  waiting_approval_at timestamptz,
  replied_at timestamptz,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.lumiel_customer_request_events (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references public.lumiel_customer_requests(id) on delete cascade,
  event_type text not null check (event_type in ('created','status_changed','classified','draft_created','task_created','note')),
  from_status text,
  to_status text,
  actor text not null default 'system' check (char_length(actor) between 1 and 80),
  detail jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists lumiel_customer_requests_status_created_idx
  on public.lumiel_customer_requests(status, created_at);
create index if not exists lumiel_customer_requests_contact_hash_created_idx
  on public.lumiel_customer_requests(contact_hash, created_at desc);
create index if not exists lumiel_customer_request_events_request_created_idx
  on public.lumiel_customer_request_events(request_id, created_at);

create or replace function public.lumiel_customer_request_guard()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  if tg_op = 'UPDATE' and new.status <> old.status then
    if not (
      (old.status = 'new' and new.status in ('processing','test_closed')) or
      (old.status = 'processing' and new.status in ('waiting_tri_approval','test_closed')) or
      (old.status = 'waiting_tri_approval' and new.status in ('processing','replied','test_closed')) or
      (old.status = 'replied' and new.status in ('completed','test_closed'))
    ) then
      raise exception 'Invalid customer request transition % to %', old.status, new.status using errcode = '23514';
    end if;
    if new.status = 'processing' then new.processing_at = coalesce(new.processing_at, now()); end if;
    if new.status = 'waiting_tri_approval' then
      new.waiting_approval_at = coalesce(new.waiting_approval_at, now());
      new.reported_at = coalesce(new.reported_at, now());
    end if;
    if new.status = 'replied' then new.replied_at = coalesce(new.replied_at, now()); end if;
    if new.status in ('completed','test_closed') then new.completed_at = coalesce(new.completed_at, now()); end if;
  end if;
  return new;
end;
$$;

drop trigger if exists lumiel_customer_requests_guard on public.lumiel_customer_requests;
create trigger lumiel_customer_requests_guard
before update on public.lumiel_customer_requests
for each row execute function public.lumiel_customer_request_guard();

create or replace function public.lumiel_customer_request_event()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    insert into public.lumiel_customer_request_events(request_id,event_type,to_status,actor,detail)
    values (new.id,'created',new.status,'customer',jsonb_build_object('need_type',new.need_type,'is_test',new.is_test));
  elsif new.status <> old.status then
    insert into public.lumiel_customer_request_events(request_id,event_type,from_status,to_status,actor,detail)
    values (new.id,'status_changed',old.status,new.status,coalesce(nullif(current_setting('lumiel.actor',true),''),'admin'),jsonb_build_object('department_code',new.department_code,'task_id',new.task_id));
  end if;
  return new;
end;
$$;

drop trigger if exists lumiel_customer_requests_event on public.lumiel_customer_requests;
create trigger lumiel_customer_requests_event
after insert or update of status on public.lumiel_customer_requests
for each row execute function public.lumiel_customer_request_event();

create or replace function public.submit_lumiel_customer_request(
  p_customer_name text,
  p_contact_type text,
  p_contact_value text,
  p_need_type text,
  p_content text,
  p_preferred_language text default 'vi',
  p_consent_to_contact boolean default false,
  p_website text default ''
)
returns table(request_code text, status text, created_at timestamptz)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_name text := btrim(coalesce(p_customer_name,''));
  v_contact_type text := lower(btrim(coalesce(p_contact_type,'')));
  v_contact text := btrim(coalesce(p_contact_value,''));
  v_need text := lower(btrim(coalesce(p_need_type,'')));
  v_content text := btrim(coalesce(p_content,''));
  v_language text := lower(btrim(coalesce(p_preferred_language,'vi')));
  v_hash text;
  v_code text;
  v_row public.lumiel_customer_requests%rowtype;
  v_recent_contact integer;
  v_recent_global integer;
begin
  if coalesce(btrim(p_website),'') <> '' then
    raise exception 'Invalid request' using errcode = '22023';
  end if;
  if char_length(v_name) not between 2 and 160 then raise exception 'Invalid name' using errcode='22023'; end if;
  if v_contact_type not in ('email','phone','telegram') then raise exception 'Invalid contact type' using errcode='22023'; end if;
  if char_length(v_contact) not between 3 and 200 then raise exception 'Invalid contact' using errcode='22023'; end if;
  if v_contact_type='email' and v_contact !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$' then
    raise exception 'Invalid email' using errcode='22023';
  end if;
  if v_need not in ('facebook_care','content_media','infographic','presentation','ai_agent','platform_operations','member_care','other') then
    raise exception 'Invalid need type' using errcode='22023';
  end if;
  if char_length(v_content) not between 5 and 3000 then raise exception 'Invalid content' using errcode='22023'; end if;
  if v_language not in ('vi','en') then raise exception 'Invalid language' using errcode='22023'; end if;
  if p_consent_to_contact is not true then raise exception 'Consent required' using errcode='22023'; end if;

  v_hash := encode(extensions.digest(lower(v_contact_type || ':' || v_contact), 'sha256'), 'hex');
  perform pg_advisory_xact_lock(hashtext('lumiel_customer_request:' || v_hash));
  perform pg_advisory_xact_lock(hashtext('lumiel_customer_request:global'));

  select count(*) into v_recent_contact
  from public.lumiel_customer_requests r
  where r.contact_hash = v_hash and r.created_at >= now() - interval '1 hour';
  if v_recent_contact >= 3 then
    raise exception 'Customer request limit reached' using errcode='PT429';
  end if;

  select count(*) into v_recent_global
  from public.lumiel_customer_requests r
  where r.created_at >= now() - interval '1 hour';
  if v_recent_global >= 30 then
    raise exception 'Customer request global limit reached' using errcode='PT429';
  end if;

  loop
    v_code := 'LUM-' || to_char(now() at time zone 'Asia/Kuala_Lumpur','YYYYMMDD') || '-' ||
      upper(substr(encode(extensions.gen_random_bytes(6),'hex'),1,6));
    exit when not exists (select 1 from public.lumiel_customer_requests r where r.request_code=v_code);
  end loop;

  insert into public.lumiel_customer_requests(
    request_code,customer_name,contact_type,contact_value,contact_hash,need_type,content,
    preferred_language,consent_to_contact,status,is_test
  ) values (
    v_code,v_name,v_contact_type,v_contact,v_hash,v_need,v_content,
    v_language,true,'new',false
  ) returning * into v_row;

  return query select v_row.request_code, v_row.status, v_row.created_at;
end;
$$;

alter table public.lumiel_customer_requests enable row level security;
alter table public.lumiel_customer_request_events enable row level security;

revoke all on public.lumiel_customer_requests from public, anon, authenticated;
revoke all on public.lumiel_customer_request_events from public, anon, authenticated;
grant select, update on public.lumiel_customer_requests to authenticated;
grant select on public.lumiel_customer_request_events to authenticated;
grant all on public.lumiel_customer_requests to service_role;
grant all on public.lumiel_customer_request_events to service_role;

drop policy if exists lumiel_customer_requests_admin_read on public.lumiel_customer_requests;
create policy lumiel_customer_requests_admin_read
on public.lumiel_customer_requests for select to authenticated
using (public.is_lumiel_admin());

drop policy if exists lumiel_customer_requests_admin_update on public.lumiel_customer_requests;
create policy lumiel_customer_requests_admin_update
on public.lumiel_customer_requests for update to authenticated
using (public.is_lumiel_admin()) with check (public.is_lumiel_admin());

drop policy if exists lumiel_customer_request_events_admin_read on public.lumiel_customer_request_events;
create policy lumiel_customer_request_events_admin_read
on public.lumiel_customer_request_events for select to authenticated
using (public.is_lumiel_admin());

revoke all on function public.lumiel_customer_request_guard() from public, anon, authenticated;
revoke all on function public.lumiel_customer_request_event() from public, anon, authenticated;
revoke all on function public.submit_lumiel_customer_request(text,text,text,text,text,text,boolean,text) from public;
grant execute on function public.submit_lumiel_customer_request(text,text,text,text,text,text,boolean,text)
  to anon, authenticated, service_role;

commit;
