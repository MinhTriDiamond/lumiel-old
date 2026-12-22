-- Apply once in a transaction after Phase 00.
lock table public.lumiel_tasks, public.lumiel_approvals in share row exclusive mode;
do $$ begin
  if exists (select from public.lumiel_tasks where not is_test) then
    raise exception 'Review existing real tasks before upgrade';
  end if;
end $$;
create schema lumiel_pre_phase01;
revoke all on schema lumiel_pre_phase01 from public,anon,authenticated,service_role;
create table lumiel_pre_phase01.tasks as table public.lumiel_tasks;
create table lumiel_pre_phase01.approvals as table public.lumiel_approvals;
revoke all on all tables in schema lumiel_pre_phase01 from public,anon,authenticated,service_role;

alter table public.lumiel_tasks
  add column parent_id uuid references public.lumiel_tasks,
  add column depends_on uuid references public.lumiel_tasks,
  add column acceptance_criteria text,
  add column revision_note text,
  add column revision integer not null default 0;
create index lumiel_children on public.lumiel_tasks(parent_id);
create index lumiel_dependents on public.lumiel_tasks(depends_on);
alter table public.lumiel_approvals add column task_id uuid references public.lumiel_tasks;
create unique index lumiel_pending on public.lumiel_approvals(task_id) where status='waiting';
revoke update(status,updated_at) on public.lumiel_tasks from authenticated;

-- Only link to existing siblings. Immutable edges cannot form cycles.
create function public.lumiel_prepare_task() returns trigger
language plpgsql security definer set search_path='' as $$
begin
  if not public.is_lumiel_admin() then raise insufficient_privilege; end if;
  if new.status <> 'waiting_approval' or new.is_test or new.visibility <> 'private'
     or new.deliverable is not null or new.cost_amount <> 0
     or nullif(trim(new.acceptance_criteria),'') is null or length(trim(new.title))<3
     or nullif(trim(new.expected_result),'') is null
     or new.primary_code=new.reviewer_code
     or (select count(*) from public.lumiel_departments where code in (new.primary_code,new.reviewer_code))<>2
     then raise exception 'invalid assignment'; end if;
  if new.parent_id is not null then
    perform 1 from public.lumiel_tasks where id=new.parent_id and not is_test
      and status not in ('completed','stopped','test_closed') for update;
    if not found then raise exception 'closed parent'; end if;
  end if;
  if new.depends_on is not null then
    perform 1 from public.lumiel_tasks where id=new.depends_on and not is_test
      and parent_id is not distinct from new.parent_id and status not in ('stopped','test_closed') for update;
    if not found then raise exception 'invalid dependency'; end if;
  end if;
  new.created_by:=auth.uid()::text;
  new.created_at:=now();
  new.updated_at:=now();
  new.revision:=0;
  return new;
end $$;
revoke all on function public.lumiel_prepare_task() from public,anon,authenticated;
create trigger prepare_task before insert on public.lumiel_tasks
for each row execute function public.lumiel_prepare_task();

create function public.lumiel_open_approval() returns trigger
language plpgsql security definer set search_path='' as $$
begin
  insert into public.lumiel_approvals(task_id,title,detail,requested_by)
  values(new.id,new.title,new.acceptance_criteria,auth.uid());
  return null;
end $$;
revoke all on function public.lumiel_open_approval() from public,anon,authenticated;
create trigger open_approval after insert or update of status on public.lumiel_tasks
for each row when(new.status='waiting_approval') execute function public.lumiel_open_approval();

create function public.lumiel_transition(p_id uuid,p_revision integer,p_status text,p_result text default null)
returns void language plpgsql security definer set search_path='' as $$
declare t public.lumiel_tasks;
begin
  if not public.is_lumiel_admin() then raise insufficient_privilege; end if;
  select * into t from public.lumiel_tasks where id=p_id and not is_test and revision=p_revision for update;
  if not found then raise exception 'stale task'; end if;
  if p_status is null or not (case t.status
    when 'waiting_approval' then p_status in ('approved','needs_revision','stopped')
    when 'approved' then p_status in ('working','stopped')
    when 'working' then p_status in ('completed','needs_revision','stopped')
    when 'needs_revision' then p_status in ('waiting_approval','stopped')
    else false end) then raise exception 'invalid transition'; end if;
  if p_status='working' and t.depends_on is not null and not exists
    (select from public.lumiel_tasks where id=t.depends_on and status='completed')
    then raise exception 'dependency pending'; end if;
  if p_status in ('completed','stopped') and exists
    (select from public.lumiel_tasks where (parent_id=t.id or (p_status='stopped' and depends_on=t.id))
     and status not in ('completed','stopped'))
    then raise exception 'open related tasks'; end if;
  if p_status in ('completed','waiting_approval','needs_revision') and nullif(trim(p_result),'') is null
    then raise exception 'missing result'; end if;
  if t.status='waiting_approval' then
    update public.lumiel_approvals set status=case when p_status='approved' then 'approved' else 'rejected' end,
      decided_by=auth.uid(),decided_at=now(),updated_at=now() where task_id=t.id and status='waiting';
    if not found then raise exception 'missing approval'; end if;
  end if;
  update public.lumiel_tasks set status=p_status,revision=revision+1,updated_at=now(),
    revision_note=case when p_status in ('needs_revision','waiting_approval') then trim(p_result) else revision_note end,
    deliverable=case when p_status='completed' then trim(p_result) else deliverable end
    where id=t.id;
  insert into public.lumiel_audit_logs(actor_id,action,entity_type,entity_id,detail)
    values(auth.uid(),'transition','lumiel_tasks',t.id::text,
      jsonb_build_object('previous',t.status,'status',p_status,'revision',t.revision+1,
        'note',case when p_status in ('needs_revision','waiting_approval') then p_result end));
end $$;
revoke all on function public.lumiel_transition(uuid,integer,text,text) from public,anon;
grant execute on function public.lumiel_transition(uuid,integer,text,text) to authenticated;
