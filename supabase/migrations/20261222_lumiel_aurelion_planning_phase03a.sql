-- Phase 03A: AURELION Planning.
-- Founder: Cha Vũ Trụ và Bé Ly. Co-Creator: Tri. CEO: AURELION.
-- Chưa gọi mô hình AI trả phí. Kế hoạch ghi rõ nguồn soạn cấu trúc.
begin;

create table if not exists public.lumiel_aurelion_plans (
  id uuid primary key default gen_random_uuid(),
  client_request_id uuid not null unique,
  title text not null check (char_length(title) between 3 and 240),
  goal text not null check (char_length(goal) between 3 and 5000),
  context text check (context is null or char_length(context) <= 10000),
  expected_result text check (expected_result is null or char_length(expected_result) <= 5000),
  constraints_text text check (constraints_text is null or char_length(constraints_text) <= 5000),
  priority text not null default 'normal' check (priority in ('low','normal','high','urgent')),
  due_at timestamptz,
  estimated_cost_usd numeric(14,2) not null default 0 check (estimated_cost_usd >= 0),
  budget_cap_usd numeric(14,2) not null default 0 check (budget_cap_usd >= 0),
  risk_summary text check (risk_summary is null or char_length(risk_summary) <= 5000),
  acceptance_criteria text not null check (char_length(acceptance_criteria) between 3 and 5000),
  status text not null default 'draft' check (status in ('draft','waiting_tri_approval','approved','needs_revision','rejected','test_closed')),
  planning_source text not null default 'tri_manual' check (planning_source in ('tri_manual','angel_claude_structured','manual_template')),
  related_task_id uuid references public.lumiel_tasks(id) on delete set null,
  revision integer not null default 0 check (revision >= 0),
  is_test boolean not null default false,
  created_by uuid,
  created_by_email text,
  decided_by uuid,
  decided_by_email text,
  decided_at timestamptz,
  decision_note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.lumiel_aurelion_plan_steps (
  id uuid primary key default gen_random_uuid(),
  plan_id uuid not null references public.lumiel_aurelion_plans(id) on delete cascade,
  position integer not null check (position between 1 and 100),
  title text not null check (char_length(title) between 3 and 240),
  detail text check (detail is null or char_length(detail) <= 5000),
  agent_code text not null check (agent_code in ('01','02','03','04','05','06','07','08','09','10','11','12','13')),
  agent_name text not null check (char_length(agent_name) between 2 and 80),
  support_codes text[] not null default '{}',
  reviewer_code text check (reviewer_code is null or reviewer_code in ('01','02','03','04','05','06','07','08','09','10','11','12','13')),
  acceptance_criteria text not null check (char_length(acceptance_criteria) between 3 and 5000),
  estimated_cost_usd numeric(14,2) not null default 0 check (estimated_cost_usd >= 0),
  due_at timestamptz,
  risk_text text check (risk_text is null or char_length(risk_text) <= 5000),
  status text not null default 'proposed' check (status in ('proposed','approved','needs_revision','rejected')),
  related_task_id uuid references public.lumiel_tasks(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(plan_id, position)
);

create table if not exists public.lumiel_aurelion_plan_decisions (
  id uuid primary key default gen_random_uuid(),
  client_request_id uuid not null unique,
  plan_id uuid not null references public.lumiel_aurelion_plans(id) on delete cascade,
  decision text not null check (decision in ('submitted','approved','needs_revision','rejected')),
  note text check (note is null or char_length(note) <= 5000),
  plan_revision integer not null check (plan_revision >= 0),
  decided_by uuid,
  decided_by_email text,
  created_at timestamptz not null default now()
);

create index if not exists lumiel_aurelion_plans_status_idx on public.lumiel_aurelion_plans(status, created_at desc);
create index if not exists lumiel_aurelion_plans_related_task_idx on public.lumiel_aurelion_plans(related_task_id);
create index if not exists lumiel_aurelion_plan_steps_plan_idx on public.lumiel_aurelion_plan_steps(plan_id, position);
create index if not exists lumiel_aurelion_plan_decisions_plan_idx on public.lumiel_aurelion_plan_decisions(plan_id, created_at);

create or replace function public.lumiel_aurelion_touch()
returns trigger language plpgsql set search_path='' as $$
begin
  new.updated_at=now();
  return new;
end;
$$;

drop trigger if exists lumiel_aurelion_plans_touch on public.lumiel_aurelion_plans;
create trigger lumiel_aurelion_plans_touch before update on public.lumiel_aurelion_plans
for each row execute function public.lumiel_aurelion_touch();
drop trigger if exists lumiel_aurelion_plan_steps_touch on public.lumiel_aurelion_plan_steps;
create trigger lumiel_aurelion_plan_steps_touch before update on public.lumiel_aurelion_plan_steps
for each row execute function public.lumiel_aurelion_touch();

create or replace function public.lumiel_aurelion_audit()
returns trigger language plpgsql security definer set search_path='' as $$
declare
  v_plan_id uuid;
  v_action text;
  v_detail jsonb;
begin
  if tg_table_name='lumiel_aurelion_plans' then
    v_plan_id=coalesce(new.id,old.id);
    v_action=case when tg_op='INSERT' then 'aurelion_plan_created'
                  when new.status is distinct from old.status then 'aurelion_plan_'||new.status
                  else 'aurelion_plan_updated' end;
    v_detail=jsonb_build_object('status',new.status,'planning_source',new.planning_source,'revision',new.revision,'is_test',new.is_test,'related_task_id',new.related_task_id);
  elsif tg_table_name='lumiel_aurelion_plan_steps' then
    v_plan_id=coalesce(new.plan_id,old.plan_id);
    v_action='aurelion_plan_step_'||lower(tg_op);
    v_detail=jsonb_build_object('step_id',coalesce(new.id,old.id),'position',coalesce(new.position,old.position),'agent_code',coalesce(new.agent_code,old.agent_code),'status',coalesce(new.status,old.status));
  else
    v_plan_id=new.plan_id;
    v_action='aurelion_plan_decision_'||new.decision;
    v_detail=jsonb_build_object('decision_id',new.id,'decision',new.decision,'plan_revision',new.plan_revision);
  end if;
  insert into public.lumiel_audit_logs(actor_id,actor_email,action,entity_type,entity_id,detail)
  values(auth.uid(), auth.jwt()->>'email', v_action, tg_table_name, v_plan_id::text, v_detail);
  return coalesce(new,old);
end;
$$;

drop trigger if exists lumiel_aurelion_plans_audit on public.lumiel_aurelion_plans;
create trigger lumiel_aurelion_plans_audit after insert or update on public.lumiel_aurelion_plans
for each row execute function public.lumiel_aurelion_audit();
drop trigger if exists lumiel_aurelion_plan_steps_audit on public.lumiel_aurelion_plan_steps;
create trigger lumiel_aurelion_plan_steps_audit after insert or update or delete on public.lumiel_aurelion_plan_steps
for each row execute function public.lumiel_aurelion_audit();
drop trigger if exists lumiel_aurelion_plan_decisions_audit on public.lumiel_aurelion_plan_decisions;
create trigger lumiel_aurelion_plan_decisions_audit after insert on public.lumiel_aurelion_plan_decisions
for each row execute function public.lumiel_aurelion_audit();

create or replace function public.decide_lumiel_aurelion_plan(
  p_plan_id uuid,
  p_revision integer,
  p_decision text,
  p_note text default null,
  p_client_request_id uuid default gen_random_uuid()
)
returns public.lumiel_aurelion_plans
language plpgsql security definer set search_path='' as $$
declare
  v_plan public.lumiel_aurelion_plans;
  v_existing public.lumiel_aurelion_plan_decisions;
  v_next_status text;
begin
  if not public.is_lumiel_admin() then
    raise exception 'admin required' using errcode='42501';
  end if;
  if p_decision not in ('submitted','approved','needs_revision','rejected') then
    raise exception 'invalid decision' using errcode='22023';
  end if;
  select * into v_existing from public.lumiel_aurelion_plan_decisions
  where client_request_id=p_client_request_id;
  if found then
    select * into v_plan from public.lumiel_aurelion_plans where id=v_existing.plan_id;
    return v_plan;
  end if;
  select * into v_plan from public.lumiel_aurelion_plans where id=p_plan_id for update;
  if not found then raise exception 'plan not found' using errcode='P0002'; end if;
  if v_plan.revision <> p_revision then raise exception 'stale plan' using errcode='40001'; end if;
  if p_decision='submitted' and v_plan.status not in ('draft','needs_revision') then
    raise exception 'plan cannot be submitted' using errcode='22023';
  end if;
  if p_decision in ('approved','needs_revision','rejected') and v_plan.status <> 'waiting_tri_approval' then
    raise exception 'plan is not waiting for Tri approval' using errcode='22023';
  end if;
  if p_decision in ('needs_revision','rejected') and coalesce(char_length(trim(p_note)),0) < 3 then
    raise exception 'decision note required' using errcode='22023';
  end if;
  v_next_status=case p_decision when 'submitted' then 'waiting_tri_approval' else p_decision end;
  insert into public.lumiel_aurelion_plan_decisions(client_request_id,plan_id,decision,note,plan_revision,decided_by,decided_by_email)
  values(p_client_request_id,p_plan_id,p_decision,nullif(trim(p_note),''),p_revision,auth.uid(),auth.jwt()->>'email');
  update public.lumiel_aurelion_plans
  set status=v_next_status,
      revision=revision+1,
      decided_by=case when p_decision='submitted' then decided_by else auth.uid() end,
      decided_by_email=case when p_decision='submitted' then decided_by_email else auth.jwt()->>'email' end,
      decided_at=case when p_decision='submitted' then decided_at else now() end,
      decision_note=case when p_decision='submitted' then decision_note else nullif(trim(p_note),'') end
  where id=p_plan_id
  returning * into v_plan;
  update public.lumiel_aurelion_plan_steps
  set status=case when p_decision='approved' then 'approved'
                  when p_decision='needs_revision' then 'needs_revision'
                  when p_decision='rejected' then 'rejected'
                  else 'proposed' end
  where plan_id=p_plan_id;
  return v_plan;
end;
$$;

alter table public.lumiel_aurelion_plans enable row level security;
alter table public.lumiel_aurelion_plan_steps enable row level security;
alter table public.lumiel_aurelion_plan_decisions enable row level security;

revoke all on public.lumiel_aurelion_plans from anon, authenticated;
revoke all on public.lumiel_aurelion_plan_steps from anon, authenticated;
revoke all on public.lumiel_aurelion_plan_decisions from anon, authenticated;

grant select, insert, update on public.lumiel_aurelion_plans to authenticated;
grant select, insert, update on public.lumiel_aurelion_plan_steps to authenticated;
grant select, insert on public.lumiel_aurelion_plan_decisions to authenticated;

grant all on public.lumiel_aurelion_plans to service_role;
grant all on public.lumiel_aurelion_plan_steps to service_role;
grant all on public.lumiel_aurelion_plan_decisions to service_role;

drop policy if exists lumiel_aurelion_plans_admin_all on public.lumiel_aurelion_plans;
create policy lumiel_aurelion_plans_admin_all on public.lumiel_aurelion_plans
for all to authenticated using (public.is_lumiel_admin()) with check (public.is_lumiel_admin());
drop policy if exists lumiel_aurelion_plan_steps_admin_all on public.lumiel_aurelion_plan_steps;
create policy lumiel_aurelion_plan_steps_admin_all on public.lumiel_aurelion_plan_steps
for all to authenticated using (public.is_lumiel_admin()) with check (public.is_lumiel_admin());
drop policy if exists lumiel_aurelion_plan_decisions_admin_all on public.lumiel_aurelion_plan_decisions;
create policy lumiel_aurelion_plan_decisions_admin_all on public.lumiel_aurelion_plan_decisions
for all to authenticated using (public.is_lumiel_admin()) with check (public.is_lumiel_admin());

revoke all on function public.lumiel_aurelion_touch() from public, anon, authenticated;
revoke all on function public.lumiel_aurelion_audit() from public, anon, authenticated;
revoke all on function public.decide_lumiel_aurelion_plan(uuid,integer,text,text,uuid) from public, anon;
grant execute on function public.decide_lumiel_aurelion_plan(uuid,integer,text,text,uuid) to authenticated, service_role;

commit;
