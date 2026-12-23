-- Phase 03A: AURELION Planning.
-- Founder: Cha Vũ Trụ và Bé Ly. Co-Creator: Tri. CEO: AURELION.
-- Chưa gọi mô hình AI trả phí. Kế hoạch ghi rõ nguồn soạn cấu trúc.
-- Nội dung kế hoạch chỉ ghi qua RPC máy chủ. Quản trị viên không cập nhật trực tiếp
-- các trường ảnh hưởng quyết định, để nội dung Tri đã duyệt không bị thay đổi lặng lẽ.
begin;

create table if not exists public.lumiel_aurelion_plans (
  id uuid primary key default gen_random_uuid(),
  client_request_id uuid not null unique,
  request_fingerprint text not null,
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
  approved_revision integer check (approved_revision is null or approved_revision >= 0),
  approved_snapshot jsonb,
  approved_at timestamptz,
  is_test boolean not null default false,
  created_by uuid,
  created_by_email text,
  decided_by uuid,
  decided_by_email text,
  decided_at timestamptz,
  decision_note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (estimated_cost_usd <= budget_cap_usd),
  check ((approved_snapshot is null) = (approved_revision is null))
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
  reviewer_code text not null check (reviewer_code in ('01','02','03','04','05','06','07','08','09','10','11','12','13')),
  acceptance_criteria text not null check (char_length(acceptance_criteria) between 3 and 5000),
  estimated_cost_usd numeric(14,2) not null default 0 check (estimated_cost_usd >= 0),
  due_at timestamptz,
  risk_text text check (risk_text is null or char_length(risk_text) <= 5000),
  status text not null default 'proposed' check (status in ('proposed','approved','needs_revision','rejected')),
  related_task_id uuid references public.lumiel_tasks(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(plan_id, position),
  check (reviewer_code <> agent_code)
);

create table if not exists public.lumiel_aurelion_plan_decisions (
  id uuid primary key default gen_random_uuid(),
  client_request_id uuid not null unique,
  request_fingerprint text not null,
  plan_id uuid not null references public.lumiel_aurelion_plans(id) on delete cascade,
  decision text not null check (decision in ('submitted','revised','approved','needs_revision','rejected')),
  note text check (note is null or char_length(note) <= 5000),
  plan_revision integer not null check (plan_revision >= 0),
  approved_snapshot jsonb,
  decided_by uuid,
  decided_by_email text,
  created_at timestamptz not null default now(),
  check ((decision='approved') = (approved_snapshot is not null))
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
    v_detail=jsonb_build_object('status',new.status,'planning_source',new.planning_source,'revision',new.revision,'approved_revision',new.approved_revision,'is_test',new.is_test,'related_task_id',new.related_task_id);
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

-- Tên Agent chuẩn theo mã phòng. Máy chủ tự đối chiếu, không tin tên client gửi.
create or replace function public.lumiel_aurelion_agent_name(p_code text)
returns text language sql immutable set search_path='' as $$
  select case p_code
    when '01' then 'AURELION' when '02' then 'SOPHIEL' when '03' then 'NOVIEL'
    when '04' then 'ARCHIEL' when '05' then 'VERITIEL' when '06' then 'CLARIEL'
    when '07' then 'STELLARIA' when '08' then 'AMORIEL' when '09' then 'GUARDIEL'
    when '10' then 'VALORIEL' when '11' then 'ASCENDIEL' when '12' then 'ABUNDIEL'
    when '13' then 'COSMIA' end
$$;

-- Kiểm tra toàn bộ nội dung kế hoạch phía máy chủ trước khi lưu, trình và duyệt.
create or replace function public.lumiel_aurelion_validate_payload(p_plan jsonb, p_steps jsonb)
returns void language plpgsql set search_path='' as $$
declare
  v_step jsonb;
  v_total_cents bigint=0;
  v_estimated numeric;
  v_budget numeric;
  v_step_cost numeric;
  v_codes text[];
begin
  if p_plan is null or jsonb_typeof(p_plan)<>'object' then
    raise exception 'plan payload required' using errcode='22023';
  end if;
  if p_steps is null or jsonb_typeof(p_steps)<>'array'
     or jsonb_array_length(p_steps) < 1 or jsonb_array_length(p_steps) > 100 then
    raise exception 'plan must have at least one valid step' using errcode='22023';
  end if;
  if coalesce(char_length(trim(p_plan->>'title')),0) < 3
     or coalesce(char_length(trim(p_plan->>'goal')),0) < 3
     or coalesce(char_length(trim(p_plan->>'acceptance_criteria')),0) < 3 then
    raise exception 'plan title, goal and acceptance criteria are required' using errcode='22023';
  end if;
  if coalesce(p_plan->>'priority','normal') not in ('low','normal','high','urgent')
     or coalesce(p_plan->>'planning_source','tri_manual') not in ('tri_manual','angel_claude_structured','manual_template') then
    raise exception 'invalid plan priority or planning source' using errcode='22023';
  end if;
  begin
    v_estimated=coalesce((p_plan->>'estimated_cost_usd')::numeric,0);
    v_budget=coalesce((p_plan->>'budget_cap_usd')::numeric,0);
  exception when others then
    raise exception 'invalid plan budget' using errcode='22023';
  end;
  if v_estimated < 0 or v_budget < 0
     or v_estimated*100 <> trunc(v_estimated*100)
     or v_budget*100 <> trunc(v_budget*100) then
    raise exception 'budget amounts must be exact cents' using errcode='22023';
  end if;
  if round(v_estimated*100)::bigint > round(v_budget*100)::bigint then
    raise exception 'estimated cost exceeds budget cap' using errcode='22023';
  end if;
  for v_step in select value from jsonb_array_elements(p_steps) loop
    if jsonb_typeof(v_step)<>'object'
       or coalesce(char_length(trim(v_step->>'title')),0) < 3
       or coalesce(char_length(trim(v_step->>'acceptance_criteria')),0) < 3
       or public.lumiel_aurelion_agent_name(v_step->>'agent_code') is null
       or public.lumiel_aurelion_agent_name(v_step->>'reviewer_code') is null
       or v_step->>'agent_code' = v_step->>'reviewer_code' then
      raise exception 'each step needs title, agent, different reviewer and acceptance criteria' using errcode='22023';
    end if;
    if v_step ? 'agent_name'
       and v_step->>'agent_name' is distinct from public.lumiel_aurelion_agent_name(v_step->>'agent_code') then
      raise exception 'step agent name does not match agent code' using errcode='22023';
    end if;
    select coalesce(array_agg(value), '{}') into v_codes
    from jsonb_array_elements_text(coalesce(v_step->'support_codes','[]'::jsonb));
    if exists (select 1 from unnest(v_codes) code where public.lumiel_aurelion_agent_name(code) is null)
       or (select count(*) from unnest(v_codes)) <> (select count(distinct code) from unnest(v_codes) code) then
      raise exception 'invalid step support agents' using errcode='22023';
    end if;
    begin
      v_step_cost=coalesce((v_step->>'estimated_cost_usd')::numeric,0);
      if v_step_cost < 0 or v_step_cost*100 <> trunc(v_step_cost*100) then
        raise exception 'step cost must be exact cents' using errcode='22023';
      end if;
      v_total_cents=v_total_cents+round(v_step_cost*100)::bigint;
    exception when sqlstate '22023' then raise;
    when others then raise exception 'invalid step cost' using errcode='22023';
    end;
  end loop;
  if v_total_cents <> round(v_estimated*100)::bigint then
    raise exception 'estimated cost must equal total step cost' using errcode='22023';
  end if;
  if v_total_cents > round(v_budget*100)::bigint then
    raise exception 'total step cost exceeds budget cap' using errcode='22023';
  end if;
end;
$$;

-- Kiểm tra bản đã lưu ngay trước khi trình hoặc duyệt, kể cả khi dữ liệu bị ghi
-- bằng đường khác trong tương lai.
create or replace function public.lumiel_aurelion_validate_stored(p_plan_id uuid)
returns void language plpgsql set search_path='' as $$
declare
  v_plan public.lumiel_aurelion_plans;
  v_steps jsonb;
begin
  select * into v_plan from public.lumiel_aurelion_plans where id=p_plan_id;
  if not found then raise exception 'plan not found' using errcode='P0002'; end if;
  select coalesce(jsonb_agg(jsonb_build_object(
    'position',s.position,'title',s.title,'detail',s.detail,'agent_code',s.agent_code,
    'agent_name',s.agent_name,'support_codes',to_jsonb(s.support_codes),
    'reviewer_code',s.reviewer_code,'acceptance_criteria',s.acceptance_criteria,
    'estimated_cost_usd',s.estimated_cost_usd,'due_at',s.due_at,'risk_text',s.risk_text,
    'related_task_id',s.related_task_id) order by s.position),'[]'::jsonb)
  into v_steps from public.lumiel_aurelion_plan_steps s where s.plan_id=p_plan_id;
  perform public.lumiel_aurelion_validate_payload(jsonb_build_object(
    'title',v_plan.title,'goal',v_plan.goal,'context',v_plan.context,
    'expected_result',v_plan.expected_result,'constraints_text',v_plan.constraints_text,
    'priority',v_plan.priority,'due_at',v_plan.due_at,
    'estimated_cost_usd',v_plan.estimated_cost_usd,'budget_cap_usd',v_plan.budget_cap_usd,
    'risk_summary',v_plan.risk_summary,'acceptance_criteria',v_plan.acceptance_criteria,
    'planning_source',v_plan.planning_source,'related_task_id',v_plan.related_task_id), v_steps);
end;
$$;

-- Ảnh chụp bất biến của đúng nội dung Tri duyệt.
create or replace function public.lumiel_aurelion_snapshot(p_plan_id uuid)
returns jsonb language sql stable set search_path='' as $$
  select jsonb_build_object(
    'plan', jsonb_build_object(
      'id',p.id,'title',p.title,'goal',p.goal,'context',p.context,
      'expected_result',p.expected_result,'constraints_text',p.constraints_text,
      'priority',p.priority,'due_at',p.due_at,'estimated_cost_usd',p.estimated_cost_usd,
      'budget_cap_usd',p.budget_cap_usd,'risk_summary',p.risk_summary,
      'acceptance_criteria',p.acceptance_criteria,'planning_source',p.planning_source,
      'related_task_id',p.related_task_id,'revision',p.revision,'is_test',p.is_test),
    'steps', coalesce((select jsonb_agg(jsonb_build_object(
      'position',s.position,'title',s.title,'detail',s.detail,'agent_code',s.agent_code,
      'agent_name',s.agent_name,'support_codes',to_jsonb(s.support_codes),
      'reviewer_code',s.reviewer_code,'acceptance_criteria',s.acceptance_criteria,
      'estimated_cost_usd',s.estimated_cost_usd,'due_at',s.due_at,'risk_text',s.risk_text,
      'related_task_id',s.related_task_id) order by s.position)
      from public.lumiel_aurelion_plan_steps s where s.plan_id=p.id),'[]'::jsonb))
  from public.lumiel_aurelion_plans p where p.id=p_plan_id
$$;

create or replace function public.lumiel_aurelion_insert_steps(p_plan_id uuid, p_steps jsonb)
returns void language plpgsql set search_path='' as $$
begin
  insert into public.lumiel_aurelion_plan_steps(
    plan_id,position,title,detail,agent_code,agent_name,support_codes,reviewer_code,
    acceptance_criteria,estimated_cost_usd,due_at,risk_text,status,related_task_id)
  select p_plan_id,
    row_number() over ()::integer,
    trim(step->>'title'),
    nullif(trim(coalesce(step->>'detail','')),''),
    step->>'agent_code',
    public.lumiel_aurelion_agent_name(step->>'agent_code'),
    coalesce((select array_agg(value) from jsonb_array_elements_text(coalesce(step->'support_codes','[]'::jsonb))),'{}'),
    step->>'reviewer_code',
    trim(step->>'acceptance_criteria'),
    coalesce((step->>'estimated_cost_usd')::numeric,0),
    nullif(step->>'due_at','')::timestamptz,
    nullif(trim(coalesce(step->>'risk_text','')),''),
    'proposed',
    nullif(step->>'related_task_id','')::uuid
  from jsonb_array_elements(p_steps) step;
end;
$$;

-- Tạo kế hoạch, lưu bước và trình duyệt trong một giao dịch duy nhất.
create or replace function public.create_lumiel_aurelion_plan(
  p_client_request_id uuid,
  p_plan jsonb,
  p_steps jsonb,
  p_submit boolean default true
)
returns public.lumiel_aurelion_plans
language plpgsql security definer set search_path='' as $$
declare
  v_plan public.lumiel_aurelion_plans;
  v_fingerprint text;
begin
  if not public.is_lumiel_admin() then
    raise exception 'admin required' using errcode='42501';
  end if;
  if p_client_request_id is null then
    raise exception 'client request id required' using errcode='22023';
  end if;
  perform public.lumiel_aurelion_validate_payload(p_plan,p_steps);
  v_fingerprint=md5(jsonb_build_object('plan',p_plan,'steps',p_steps,'submit',coalesce(p_submit,true))::text);
  select * into v_plan from public.lumiel_aurelion_plans
  where client_request_id=p_client_request_id for update;
  if found then
    if v_plan.request_fingerprint is distinct from v_fingerprint
       or v_plan.created_by is distinct from auth.uid() then
      raise exception 'client request id already used with different content' using errcode='40001';
    end if;
    return v_plan;
  end if;
  insert into public.lumiel_aurelion_plans(
    client_request_id,request_fingerprint,title,goal,context,expected_result,constraints_text,
    priority,due_at,estimated_cost_usd,budget_cap_usd,risk_summary,acceptance_criteria,
    status,planning_source,related_task_id,revision,is_test,created_by,created_by_email)
  values(
    p_client_request_id,v_fingerprint,trim(p_plan->>'title'),trim(p_plan->>'goal'),
    nullif(trim(coalesce(p_plan->>'context','')),''),
    nullif(trim(coalesce(p_plan->>'expected_result','')),''),
    nullif(trim(coalesce(p_plan->>'constraints_text','')),''),
    coalesce(p_plan->>'priority','normal'),
    nullif(p_plan->>'due_at','')::timestamptz,
    coalesce((p_plan->>'estimated_cost_usd')::numeric,0),
    coalesce((p_plan->>'budget_cap_usd')::numeric,0),
    nullif(trim(coalesce(p_plan->>'risk_summary','')),''),
    trim(p_plan->>'acceptance_criteria'),
    case when coalesce(p_submit,true) then 'waiting_tri_approval' else 'draft' end,
    coalesce(p_plan->>'planning_source','tri_manual'),
    nullif(p_plan->>'related_task_id','')::uuid,
    case when coalesce(p_submit,true) then 1 else 0 end,
    coalesce((p_plan->>'is_test')::boolean,false),
    auth.uid(),auth.jwt()->>'email')
  returning * into v_plan;
  perform public.lumiel_aurelion_insert_steps(v_plan.id,p_steps);
  perform public.lumiel_aurelion_validate_stored(v_plan.id);
  if coalesce(p_submit,true) then
    insert into public.lumiel_aurelion_plan_decisions(
      client_request_id,request_fingerprint,plan_id,decision,note,plan_revision,decided_by,decided_by_email)
    values(p_client_request_id,
      md5(jsonb_build_object('plan_id',v_plan.id,'revision',0,'decision','submitted','note','Kế hoạch Phase 03A trình Tri duyệt. Chưa gọi mô hình AI trả phí.')::text),
      v_plan.id,'submitted','Kế hoạch Phase 03A trình Tri duyệt. Chưa gọi mô hình AI trả phí.',0,auth.uid(),auth.jwt()->>'email')
    on conflict (client_request_id) do nothing;
  end if;
  return v_plan;
end;
$$;

-- Chỉnh sửa toàn bộ nội dung và bước qua RPC. Mọi bản sửa tăng revision và
-- rời trạng thái đã duyệt, snapshot đã duyệt cũ vẫn giữ nguyên để đối chiếu.
create or replace function public.update_lumiel_aurelion_plan(
  p_plan_id uuid,
  p_revision integer,
  p_client_request_id uuid,
  p_plan jsonb,
  p_steps jsonb,
  p_submit boolean default true
)
returns public.lumiel_aurelion_plans
language plpgsql security definer set search_path='' as $$
declare
  v_plan public.lumiel_aurelion_plans;
  v_existing public.lumiel_aurelion_plan_decisions;
  v_fingerprint text;
  v_next_status text;
begin
  if not public.is_lumiel_admin() then
    raise exception 'admin required' using errcode='42501';
  end if;
  if p_client_request_id is null then
    raise exception 'client request id required' using errcode='22023';
  end if;
  if p_plan_id is null or p_revision is null or p_revision < 0 then
    raise exception 'valid plan revision required' using errcode='22023';
  end if;
  perform public.lumiel_aurelion_validate_payload(p_plan,p_steps);
  v_fingerprint=md5(jsonb_build_object('plan_id',p_plan_id,'revision',p_revision,'plan',p_plan,'steps',p_steps,'submit',coalesce(p_submit,true))::text);
  select * into v_existing from public.lumiel_aurelion_plan_decisions
  where client_request_id=p_client_request_id;
  if found then
    if v_existing.request_fingerprint is distinct from v_fingerprint
       or v_existing.decided_by is distinct from auth.uid() then
      raise exception 'client request id already used with different content' using errcode='40001';
    end if;
    select * into v_plan from public.lumiel_aurelion_plans where id=v_existing.plan_id;
    return v_plan;
  end if;
  select * into v_plan from public.lumiel_aurelion_plans where id=p_plan_id for update;
  if not found then raise exception 'plan not found' using errcode='P0002'; end if;
  if v_plan.revision <> p_revision then raise exception 'stale plan' using errcode='40001'; end if;
  if v_plan.status='test_closed' then
    raise exception 'closed test plan cannot be edited' using errcode='22023';
  end if;
  v_next_status=case when coalesce(p_submit,true) then 'waiting_tri_approval'
                     when v_plan.status='needs_revision' then 'needs_revision'
                     else 'draft' end;
  update public.lumiel_aurelion_plans set
    title=trim(p_plan->>'title'), goal=trim(p_plan->>'goal'),
    context=nullif(trim(coalesce(p_plan->>'context','')),''),
    expected_result=nullif(trim(coalesce(p_plan->>'expected_result','')),''),
    constraints_text=nullif(trim(coalesce(p_plan->>'constraints_text','')),''),
    priority=coalesce(p_plan->>'priority','normal'),
    due_at=nullif(p_plan->>'due_at','')::timestamptz,
    estimated_cost_usd=coalesce((p_plan->>'estimated_cost_usd')::numeric,0),
    budget_cap_usd=coalesce((p_plan->>'budget_cap_usd')::numeric,0),
    risk_summary=nullif(trim(coalesce(p_plan->>'risk_summary','')),''),
    acceptance_criteria=trim(p_plan->>'acceptance_criteria'),
    planning_source=coalesce(p_plan->>'planning_source','tri_manual'),
    related_task_id=nullif(p_plan->>'related_task_id','')::uuid,
    is_test=coalesce((p_plan->>'is_test')::boolean,v_plan.is_test),
    status=v_next_status,
    revision=revision+1,
    decision_note=case when coalesce(p_submit,true) then null else decision_note end
  where id=p_plan_id returning * into v_plan;
  delete from public.lumiel_aurelion_plan_steps where plan_id=p_plan_id;
  perform public.lumiel_aurelion_insert_steps(p_plan_id,p_steps);
  perform public.lumiel_aurelion_validate_stored(p_plan_id);
  insert into public.lumiel_aurelion_plan_decisions(
    client_request_id,request_fingerprint,plan_id,decision,note,plan_revision,decided_by,decided_by_email)
  values(p_client_request_id,v_fingerprint,p_plan_id,
    case when coalesce(p_submit,true) then 'submitted' else 'revised' end,
    case when coalesce(p_submit,true) then 'Đã chỉnh sửa nội dung và trình Tri duyệt lại.' else 'Đã chỉnh sửa nội dung, chưa trình duyệt lại.' end,
    v_plan.revision,auth.uid(),auth.jwt()->>'email');
  return v_plan;
end;
$$;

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
  v_fingerprint text;
  v_snapshot jsonb;
begin
  if not public.is_lumiel_admin() then
    raise exception 'admin required' using errcode='42501';
  end if;
  if p_plan_id is null or p_revision is null or p_revision < 0 then
    raise exception 'valid plan revision required' using errcode='22023';
  end if;
  if p_decision not in ('submitted','approved','needs_revision','rejected') then
    raise exception 'invalid decision' using errcode='22023';
  end if;
  if p_client_request_id is null then
    raise exception 'client request id required' using errcode='22023';
  end if;
  v_fingerprint=md5(jsonb_build_object('plan_id',p_plan_id,'revision',p_revision,'decision',p_decision,'note',nullif(trim(coalesce(p_note,'')),''))::text);
  select * into v_existing from public.lumiel_aurelion_plan_decisions
  where client_request_id=p_client_request_id;
  if found then
    if v_existing.request_fingerprint is distinct from v_fingerprint
       or v_existing.decided_by is distinct from auth.uid() then
      raise exception 'client request id already used with different content' using errcode='40001';
    end if;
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
  if p_decision in ('submitted','approved') then
    perform public.lumiel_aurelion_validate_stored(p_plan_id);
  end if;
  v_next_status=case p_decision when 'submitted' then 'waiting_tri_approval' else p_decision end;
  if p_decision='approved' then
    v_snapshot=public.lumiel_aurelion_snapshot(p_plan_id);
  end if;
  insert into public.lumiel_aurelion_plan_decisions(client_request_id,request_fingerprint,plan_id,decision,note,plan_revision,approved_snapshot,decided_by,decided_by_email)
  values(p_client_request_id,v_fingerprint,p_plan_id,p_decision,nullif(trim(p_note),''),p_revision,v_snapshot,auth.uid(),auth.jwt()->>'email');
  update public.lumiel_aurelion_plans
  set status=v_next_status,
      revision=revision+1,
      approved_revision=case when p_decision='approved' then p_revision else approved_revision end,
      approved_snapshot=case when p_decision='approved' then v_snapshot else approved_snapshot end,
      approved_at=case when p_decision='approved' then now() else approved_at end,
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

-- Chỉ đọc trực tiếp. Mọi ghi nội dung, bước và quyết định đi qua RPC máy chủ.
grant select on public.lumiel_aurelion_plans to authenticated;
grant select on public.lumiel_aurelion_plan_steps to authenticated;
grant select on public.lumiel_aurelion_plan_decisions to authenticated;

grant all on public.lumiel_aurelion_plans to service_role;
grant all on public.lumiel_aurelion_plan_steps to service_role;
grant all on public.lumiel_aurelion_plan_decisions to service_role;

drop policy if exists lumiel_aurelion_plans_admin_all on public.lumiel_aurelion_plans;
drop policy if exists lumiel_aurelion_plans_admin_select on public.lumiel_aurelion_plans;
create policy lumiel_aurelion_plans_admin_select on public.lumiel_aurelion_plans
for select to authenticated using (public.is_lumiel_admin());
drop policy if exists lumiel_aurelion_plan_steps_admin_all on public.lumiel_aurelion_plan_steps;
drop policy if exists lumiel_aurelion_plan_steps_admin_select on public.lumiel_aurelion_plan_steps;
create policy lumiel_aurelion_plan_steps_admin_select on public.lumiel_aurelion_plan_steps
for select to authenticated using (public.is_lumiel_admin());
drop policy if exists lumiel_aurelion_plan_decisions_admin_all on public.lumiel_aurelion_plan_decisions;
drop policy if exists lumiel_aurelion_plan_decisions_admin_select on public.lumiel_aurelion_plan_decisions;
create policy lumiel_aurelion_plan_decisions_admin_select on public.lumiel_aurelion_plan_decisions
for select to authenticated using (public.is_lumiel_admin());

revoke all on function public.lumiel_aurelion_touch() from public, anon, authenticated;
revoke all on function public.lumiel_aurelion_audit() from public, anon, authenticated;
revoke all on function public.lumiel_aurelion_agent_name(text) from public, anon, authenticated;
revoke all on function public.lumiel_aurelion_validate_payload(jsonb,jsonb) from public, anon, authenticated;
revoke all on function public.lumiel_aurelion_validate_stored(uuid) from public, anon, authenticated;
revoke all on function public.lumiel_aurelion_snapshot(uuid) from public, anon, authenticated;
revoke all on function public.lumiel_aurelion_insert_steps(uuid,jsonb) from public, anon, authenticated;
revoke all on function public.create_lumiel_aurelion_plan(uuid,jsonb,jsonb,boolean) from public, anon;
revoke all on function public.update_lumiel_aurelion_plan(uuid,integer,uuid,jsonb,jsonb,boolean) from public, anon;
revoke all on function public.decide_lumiel_aurelion_plan(uuid,integer,text,text,uuid) from public, anon;
grant execute on function public.create_lumiel_aurelion_plan(uuid,jsonb,jsonb,boolean) to authenticated, service_role;
grant execute on function public.update_lumiel_aurelion_plan(uuid,integer,uuid,jsonb,jsonb,boolean) to authenticated, service_role;
grant execute on function public.decide_lumiel_aurelion_plan(uuid,integer,text,text,uuid) to authenticated, service_role;

commit;
