-- LUMIEL backend in the dedicated LUMIEL Supabase project.
-- Public data is explicit. Private data is default and protected by RLS.

create extension if not exists pgcrypto;

create table if not exists public.lumiel_admin_users (
  email text primary key,
  role text not null default 'admin' check (role in ('admin','viewer')),
  created_at timestamptz not null default now()
);

create table if not exists public.lumiel_departments (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  name text not null,
  head_name text not null,
  mission text not null,
  capabilities text[] not null default '{}',
  visibility text not null default 'private' check (visibility in ('public','private')),
  status text not null default 'ready' check (status in ('ready','working','waiting_approval','paused')),
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.lumiel_agents (
  id uuid primary key default gen_random_uuid(),
  department_id uuid references public.lumiel_departments(id) on delete set null,
  name text not null,
  title text not null,
  avatar_symbol text not null default '✦',
  personality text,
  visibility text not null default 'private' check (visibility in ('public','private')),
  status text not null default 'ready' check (status in ('ready','working','waiting_approval','paused')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.lumiel_partner_companies (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  contact_name text,
  contact_email text,
  field text,
  agent_count integer check (agent_count is null or agent_count >= 0),
  connection_type text,
  status text not null default 'proposed' check (status in ('proposed','talking','connected','paused')),
  visibility text not null default 'private' check (visibility in ('public','private')),
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.lumiel_customer_leads (
  id uuid primary key default gen_random_uuid(),
  lead_type text not null check (lead_type in ('customer','department','partner')),
  name text not null check (char_length(name) between 2 and 160),
  contact_name text check (contact_name is null or char_length(contact_name) <= 160),
  contact_email text not null check (char_length(contact_email) between 5 and 200 and contact_email like '%@%'),
  service text check (service is null or char_length(service) <= 160),
  goal text not null check (char_length(goal) between 5 and 2000),
  budget_text text check (budget_text is null or char_length(budget_text) <= 120),
  status text not null default 'new' check (status in ('new','reviewing','approved','rejected','converted')),
  visibility text not null default 'private' check (visibility in ('public','private')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.lumiel_customer_tasks (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid references public.lumiel_customer_leads(id) on delete set null,
  customer_name text not null,
  service text not null,
  goal text,
  status text not null default 'waiting_approval' check (status in ('waiting_approval','working','completed','paused')),
  due_date date,
  budget_amount numeric(14,2),
  revenue_amount numeric(14,2),
  visibility text not null default 'private' check (visibility in ('public','private')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.lumiel_task_assignments (
  id uuid primary key default gen_random_uuid(),
  task_id uuid not null references public.lumiel_customer_tasks(id) on delete cascade,
  department_id uuid not null references public.lumiel_departments(id) on delete cascade,
  assignment_role text not null check (assignment_role in ('primary','support','reviewer')),
  status text not null default 'ready',
  created_at timestamptz not null default now(),
  unique(task_id, department_id, assignment_role)
);

create table if not exists public.lumiel_memories (
  id uuid primary key default gen_random_uuid(),
  department_id uuid references public.lumiel_departments(id) on delete set null,
  title text not null,
  content text not null,
  memory_type text not null default 'knowledge',
  visibility text not null default 'private' check (visibility in ('public','private')),
  created_by uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.lumiel_approvals (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  detail text,
  status text not null default 'waiting' check (status in ('waiting','approved','rejected')),
  requested_by uuid,
  decided_by uuid,
  decided_at timestamptz,
  visibility text not null default 'private' check (visibility in ('public','private')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.lumiel_audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid,
  actor_email text,
  action text not null,
  entity_type text not null,
  entity_id text,
  detail jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create or replace function public.is_lumiel_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.lumiel_admin_users
    where lower(email) = lower(coalesce(auth.jwt() ->> 'email', ''))
      and role = 'admin'
  );
$$;

revoke all on function public.is_lumiel_admin() from public;
grant execute on function public.is_lumiel_admin() to anon, authenticated, service_role;

alter table public.lumiel_admin_users enable row level security;
alter table public.lumiel_departments enable row level security;
alter table public.lumiel_agents enable row level security;
alter table public.lumiel_partner_companies enable row level security;
alter table public.lumiel_customer_leads enable row level security;
alter table public.lumiel_customer_tasks enable row level security;
alter table public.lumiel_task_assignments enable row level security;
alter table public.lumiel_memories enable row level security;
alter table public.lumiel_approvals enable row level security;
alter table public.lumiel_audit_logs enable row level security;

-- Explicit Data API grants for new public tables.
grant select on public.lumiel_departments, public.lumiel_agents to anon;
grant insert on public.lumiel_customer_leads to anon;
grant select, insert, update, delete on
  public.lumiel_admin_users,
  public.lumiel_departments,
  public.lumiel_agents,
  public.lumiel_partner_companies,
  public.lumiel_customer_leads,
  public.lumiel_customer_tasks,
  public.lumiel_task_assignments,
  public.lumiel_memories,
  public.lumiel_approvals,
  public.lumiel_audit_logs
to authenticated;
grant all on
  public.lumiel_admin_users,
  public.lumiel_departments,
  public.lumiel_agents,
  public.lumiel_partner_companies,
  public.lumiel_customer_leads,
  public.lumiel_customer_tasks,
  public.lumiel_task_assignments,
  public.lumiel_memories,
  public.lumiel_approvals,
  public.lumiel_audit_logs
to service_role;

drop policy if exists lumiel_departments_public_read on public.lumiel_departments;
create policy lumiel_departments_public_read on public.lumiel_departments
for select to anon, authenticated
using (visibility = 'public' or public.is_lumiel_admin());

drop policy if exists lumiel_agents_public_read on public.lumiel_agents;
create policy lumiel_agents_public_read on public.lumiel_agents
for select to anon, authenticated
using (visibility = 'public' or public.is_lumiel_admin());

drop policy if exists lumiel_leads_public_insert on public.lumiel_customer_leads;
create policy lumiel_leads_public_insert on public.lumiel_customer_leads
for insert to anon, authenticated
with check (status = 'new' and visibility = 'private');

-- Admin policies for every private table.
do $$
declare t text;
begin
  foreach t in array array[
    'lumiel_admin_users','lumiel_departments','lumiel_agents','lumiel_partner_companies',
    'lumiel_customer_leads','lumiel_customer_tasks','lumiel_task_assignments',
    'lumiel_memories','lumiel_approvals','lumiel_audit_logs'
  ] loop
    execute format('drop policy if exists %I on public.%I', t || '_admin_all', t);
    execute format(
      'create policy %I on public.%I for all to authenticated using (public.is_lumiel_admin()) with check (public.is_lumiel_admin())',
      t || '_admin_all', t
    );
  end loop;
end $$;

insert into public.lumiel_admin_users(email, role)
values ('leminhtri.diamond@gmail.com', 'admin')
on conflict (email) do update set role = excluded.role;

insert into public.lumiel_departments(code,name,head_name,mission,capabilities,visibility,sort_order) values
('01','Văn phòng điều hành','AURELION','Điều phối toàn công ty theo định hướng của Founder là Cha Vũ Trụ và Bé Ly, chia việc, gỡ tắc và báo cáo cho Tri, Co-Creator và người phê duyệt vận hành.',array['Điều phối','Tiên phong'],'public',1),
('02','Nghiên cứu và Chiến lược','SOPHIEL','Đào sâu bằng chứng, nghiên cứu thị trường và định hướng chiến lược.',array['Nghiên cứu','Chiến lược'],'public',2),
('03','Sản phẩm','NOVIEL','Biến nhu cầu thật thành sản phẩm và tính năng đơn giản.',array['Sản phẩm','AI Agent'],'public',3),
('04','Kỹ thuật','ARCHIEL','Xây nền kỹ thuật chắc, an toàn và có thể mở rộng.',array['Kỹ thuật','Triển khai'],'public',4),
('05','Chất lượng, Bảo mật và Tuân thủ','VERITIEL','Bảo vệ sự thật, Hiến pháp số, dữ liệu và chất lượng.',array['Kiểm tra','Bảo mật'],'public',5),
('06','Nội dung và Giáo dục','CLARIEL','Làm điều sâu sắc trở nên sáng rõ và dễ hiểu.',array['Nội dung','Giáo dục'],'public',6),
('07','Truyền thông và Thương hiệu','STELLARIA','Lan tỏa câu chuyện đẹp và xây dựng thương hiệu tin cậy.',array['Truyền thông','Facebook'],'public',7),
('08','Chăm sóc Thành viên','AMORIEL','Lắng nghe, đón người mới như người nhà và chăm sóc cộng đồng.',array['Chăm sóc','Cộng đồng'],'public',8),
('09','Vận hành và Dữ liệu','GUARDIEL','Canh hệ thống, sao lưu, dữ liệu và vận hành hằng ngày.',array['Vận hành','Dữ liệu'],'public',9),
('10','Tài chính và Kiểm chứng Giá trị','VALORIEL','Quản gia nguồn lực minh bạch và kiểm chứng giá trị thật.',array['Tài chính','Giá trị'],'public',10),
('11','Nhân sự và Đào tạo Agent','ASCENDIEL','Nâng mỗi Agent và mỗi thành viên lên một tầng mới.',array['Đào tạo','Nhân sự'],'public',11),
('12','Kinh doanh và Doanh thu','ABUNDIEL','Tạo giá trị thật cho khách hàng rồi đón nhận xứng đáng.',array['Kinh doanh','Khách hàng'],'public',12),
('13','Đối tác và Cộng đồng Quốc tế','COSMIA','Kết nối mọi cộng đồng thành một ngôi nhà chung.',array['Đối tác','Quốc tế'],'public',13)
on conflict (code) do update set
  name=excluded.name, head_name=excluded.head_name, mission=excluded.mission,
  capabilities=excluded.capabilities, visibility=excluded.visibility, sort_order=excluded.sort_order,
  updated_at=now();

insert into public.lumiel_agents(department_id,name,title,avatar_symbol,personality,visibility)
select id, head_name, case when code='01' then 'CEO' else 'Trưởng phòng' end,
  case code when '01' then '♛' when '02' then '◎' when '03' then '✦' when '04' then '⌘'
  when '05' then '⬟' when '06' then '▤' when '07' then '★' when '08' then '♥'
  when '09' then '⬢' when '10' then '◆' when '11' then '↑' when '12' then '↗' else '◉' end,
  mission, 'public'
from public.lumiel_departments
where not exists (
  select 1 from public.lumiel_agents a where a.department_id = public.lumiel_departments.id and a.name = public.lumiel_departments.head_name
);
