import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';

const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
const migration=read('supabase/migrations/20261222_lumiel_aurelion_planning_phase03a.sql');
const admin=read('public/admin.html');
const adminJs=read('public/assets/admin.js');
const planning=read('public/assets/aurelion-planning.js');
const config=read('public/assets/config.js');

for(const table of [
  'lumiel_aurelion_plans','lumiel_aurelion_plan_steps','lumiel_aurelion_plan_decisions'
]){
  assert.ok(migration.includes('create table if not exists public.'+table),table);
  assert.ok(migration.includes('alter table public.'+table+' enable row level security'),table+' RLS');
  assert.ok(migration.includes('revoke all on public.'+table+' from anon, authenticated'),table+' revoke');
  assert.ok(migration.includes('grant all on public.'+table+' to service_role'),table+' service role');
  assert.ok(!migration.includes('grant select on public.'+table+' to anon'),table+' anon denied');
}
for(const field of ['goal','context','acceptance_criteria','estimated_cost_usd','budget_cap_usd','risk_summary','planning_source','related_task_id','revision']){
  assert.ok(migration.includes(field),field);
}
assert.ok(migration.includes("planning_source in ('tri_manual','angel_claude_structured','manual_template')"));
assert.ok(migration.includes('decide_lumiel_aurelion_plan'));
assert.ok(migration.includes('public.is_lumiel_admin()'));
assert.ok(migration.includes('lumiel_audit_logs'));
assert.ok(migration.includes('client_request_id uuid not null unique'));
assert.ok(admin.includes('AURELION Planning - Phase 03A'));
assert.ok(admin.includes('chưa gọi mô hình AI trả phí'));
assert.ok(admin.includes('không giả vờ AURELION đã tự suy luận bằng API'));
assert.ok(admin.includes('Duyệt kế hoạch chưa tự chạy việc thật'));
assert.ok(adminJs.includes('loadAurelionPlans'));
assert.ok(adminJs.includes('clearAurelionPlans'));
assert.ok(!planning.includes('innerHTML'));
assert.ok(planning.includes('textContent'));
assert.ok(planning.includes('crypto.randomUUID()'));
assert.ok(planning.includes('rpc/decide_lumiel_aurelion_plan'));
assert.ok(config.includes('location.origin === "https://lumiel-6wf.pages.dev"'));
assert.ok(!config.includes('endsWith(".lumiel-6wf.pages.dev")'));
console.log('AURELION Phase 03A planning schema, approval and preview isolation checks passed');
