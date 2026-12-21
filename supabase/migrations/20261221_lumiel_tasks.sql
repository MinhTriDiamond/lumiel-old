-- Nhiệm vụ thật Tri giao qua giao diện họp LUMIEL. Mặc định riêng tư.
create table if not exists public.lumiel_tasks (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 3 and 240),
  detail text,
  scope text not null default 'company' check (scope in ('company','ceo','department','multi')),
  department_codes text[] not null default '{}',
  primary_code text,
  support_codes text[] not null default '{}',
  reviewer_code text,
  priority text not null default 'normal' check (priority in ('low','normal','high','urgent')),
  due_at timestamptz,
  budget_cap numeric(14,2) check (budget_cap is null or budget_cap >= 0),
  cost_amount numeric(14,2) not null default 0 check (cost_amount >= 0),
  approval_level text not null default 'tri_important' check (approval_level in ('none','tri_important','tri_all')),
  allowed_data text,
  expected_result text,
  deliverable text,
  status text not null default 'waiting_approval' check (status in ('waiting_approval','approved','working','needs_revision','completed','stopped','test_closed')),
  is_test boolean not null default false,
  visibility text not null default 'private' check (visibility in ('public','private')),
  created_by text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.lumiel_tasks enable row level security;
revoke all on public.lumiel_tasks from anon;
grant select, insert, update, delete on public.lumiel_tasks to authenticated;
grant all on public.lumiel_tasks to service_role;
drop policy if exists lumiel_tasks_admin_all on public.lumiel_tasks;
create policy lumiel_tasks_admin_all on public.lumiel_tasks
for all to authenticated using (public.is_lumiel_admin()) with check (public.is_lumiel_admin());
