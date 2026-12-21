-- Sự kiện thật của tác nhân LUMIEL. Không có chuyển động trang trí.
-- Mỗi phòng chỉ có một tác nhân, chính là trưởng phòng AI Agent.
-- Public chỉ đọc sự kiện đánh dấu visibility = 'public' và chỉ thấy trường công khai an toàn.

create table if not exists public.lumiel_agent_events (
  id uuid primary key default gen_random_uuid(),
  event_type text not null check (event_type in ('meeting','inspection','task_assignment','approval_wait','collaboration','review','return','working')),
  agent_name text not null,
  department_code text not null,
  from_room text not null,
  to_room text not null,
  title_public text not null check (char_length(title_public) between 3 and 200),
  detail_private text,
  related_task_id uuid,
  related_approval_id uuid,
  presence_status text not null default 'in_room' check (presence_status in ('in_room','working','waiting_approval','meeting','inspecting','collaborating','moving','returning')),
  status text not null default 'active' check (status in ('scheduled','moving','active','waiting_approval','returning','completed','cancelled')),
  visibility text not null default 'private' check (visibility in ('public','private')),
  starts_at timestamptz not null default now(),
  ends_at timestamptz,
  result_private text,
  created_by text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (ends_at is null or ends_at > starts_at)
);

create index if not exists lumiel_agent_events_public_time_idx
  on public.lumiel_agent_events (visibility, starts_at desc);
create index if not exists lumiel_agent_events_agent_idx
  on public.lumiel_agent_events (agent_name, starts_at desc);

alter table public.lumiel_agent_events enable row level security;

-- Anon không đọc bảng gốc, chỉ đọc view công khai an toàn ở dưới.
grant select, insert, update, delete on public.lumiel_agent_events to authenticated;
grant all on public.lumiel_agent_events to service_role;

drop policy if exists lumiel_agent_events_public_read on public.lumiel_agent_events;
create policy lumiel_agent_events_public_read on public.lumiel_agent_events
for select to authenticated
using (public.is_lumiel_admin());

drop policy if exists lumiel_agent_events_admin_all on public.lumiel_agent_events;
create policy lumiel_agent_events_admin_all on public.lumiel_agent_events
for all to authenticated
using (public.is_lumiel_admin())
with check (public.is_lumiel_admin());

-- Chỉ trường công khai an toàn được anon đọc qua view này.
create or replace view public.lumiel_agent_events_public
as
select id, event_type, agent_name, department_code, from_room, to_room,
       title_public, presence_status, status, starts_at, ends_at
from public.lumiel_agent_events
where visibility = 'public';

grant select on public.lumiel_agent_events_public to anon, authenticated, service_role;
revoke all on public.lumiel_agent_events from anon;
