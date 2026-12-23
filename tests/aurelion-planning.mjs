import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {PGlite} from '@electric-sql/pglite';
import {pgcrypto} from '@electric-sql/pglite/contrib/pgcrypto';

const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
const migration=read('supabase/migrations/20261222_lumiel_aurelion_planning_phase03a.sql');
const admin=read('public/admin.html');
const adminJs=read('public/assets/admin.js');
const planning=read('public/assets/aurelion-planning.js');
const config=read('public/assets/config.js');

for(const table of ['lumiel_aurelion_plans','lumiel_aurelion_plan_steps','lumiel_aurelion_plan_decisions']){
  assert.ok(migration.includes('create table if not exists public.'+table),table);
  assert.ok(migration.includes('alter table public.'+table+' enable row level security'),table+' RLS');
  assert.ok(migration.includes('revoke all on public.'+table+' from anon, authenticated'),table+' revoke');
  assert.ok(migration.includes('grant select on public.'+table+' to authenticated'),table+' select only');
  assert.ok(!migration.includes('grant select, insert, update on public.'+table+' to authenticated'),table+' no direct write');
  assert.ok(migration.includes('grant all on public.'+table+' to service_role'),table+' service role');
  assert.ok(!migration.includes('grant select on public.'+table+' to anon'),table+' anon denied');
}
for(const token of [
  'approved_snapshot','approved_revision','request_fingerprint',
  'create_lumiel_aurelion_plan','update_lumiel_aurelion_plan','decide_lumiel_aurelion_plan',
  'lumiel_aurelion_validate_payload','lumiel_aurelion_validate_stored','lumiel_aurelion_snapshot',
  'plan must have at least one valid step','client request id already used with different content',
  'public.is_lumiel_admin()','lumiel_audit_logs'
]) assert.ok(migration.includes(token),token);
assert.ok(admin.includes('AURELION Planning - Phase 03A'));
assert.ok(admin.includes('chưa gọi mô hình AI trả phí'));
assert.ok(admin.includes('không giả vờ AURELION đã tự suy luận bằng API'));
assert.ok(admin.includes('Duyệt kế hoạch chưa tự chạy việc thật'));
assert.ok(admin.includes('aurelionCancelEdit'));
assert.ok(adminJs.includes('loadAurelionPlans'));
assert.ok(adminJs.includes('clearAurelionPlans'));
assert.ok(!planning.includes('innerHTML'));
assert.ok(planning.includes('rpc/create_lumiel_aurelion_plan'));
assert.ok(planning.includes('rpc/update_lumiel_aurelion_plan'));
assert.ok(planning.includes('rpc/decide_lumiel_aurelion_plan'));
assert.ok(!planning.includes('planFetch("lumiel_aurelion_plans",{\n          method:"POST"'));
assert.ok(planning.includes('pendingRequest'));
assert.ok(planning.includes('Chỉnh sửa và trình lại'));
assert.ok(config.includes('location.origin === "https://lumiel-6wf.pages.dev"'));
assert.ok(!config.includes('endsWith(".lumiel-6wf.pages.dev")'));

// Cơ sở dữ liệu tạm: tái hiện đúng các lỗi Codex phát hiện trên PR #12.
const db=new PGlite({extensions:{pgcrypto}});
const adminId='00000000-0000-4000-8000-000000000001';
await db.exec(`
  create role anon;
  create role authenticated;
  create role service_role bypassrls;
  create schema auth;
  create function auth.jwt() returns jsonb language sql as
    $$select current_setting('request.jwt.claims',true)::jsonb$$;
  create function auth.uid() returns uuid language sql as
    $$select (auth.jwt()->>'sub')::uuid$$;
  create table public.lumiel_tasks(id uuid primary key default gen_random_uuid(),title text);
  create table public.lumiel_audit_logs(
    id uuid primary key default gen_random_uuid(),actor_id uuid,actor_email text,
    action text,entity_type text,entity_id text,detail jsonb,created_at timestamptz default now());
  create function public.is_lumiel_admin() returns boolean language sql stable as
    $$select coalesce(auth.jwt()->>'email','')='admin@example.invalid'
      and coalesce(auth.jwt()->>'aal','')='aal2'$$;
  grant usage on schema auth to anon,authenticated,service_role;
  grant execute on function auth.jwt(),auth.uid() to anon,authenticated,service_role;
  alter default privileges in schema public grant all on tables to anon,authenticated;
`);
await db.exec(migration);
const setClaims=async claims=>{
  await db.exec('reset role');
  await db.query("select set_config('request.jwt.claims',$1,false)",[JSON.stringify(claims)]);
  await db.exec('set role authenticated');
};
await setClaims({sub:adminId,email:'admin@example.invalid',aal:'aal2'});
const one=async(sql,params=[])=>{
  const result=await db.query(sql,params);
  return result.rows[0];
};
const planPayload=(overrides={})=>({
  title:'Nghiên cứu nâng cấp website LUMIEL',
  goal:'Nghiên cứu và đề xuất phương án nâng cấp website LUMIEL',
  context:'Phase 03A',expected_result:'Báo cáo có bằng chứng',
  constraints_text:'Chỉ lập báo cáo, không tự sửa production',
  priority:'normal',due_at:null,estimated_cost_usd:0,budget_cap_usd:0,
  risk_summary:'Không suy diễn',acceptance_criteria:'Báo cáo rõ ràng và có bằng chứng',
  planning_source:'tri_manual',related_task_id:null,is_test:true,...overrides
});
const stepPayload=(overrides={})=>({
  title:'Nghiên cứu hiện trạng',detail:'Đọc dữ liệu công khai',agent_code:'02',
  agent_name:'SOPHIEL',support_codes:[],reviewer_code:'05',
  acceptance_criteria:'Báo cáo có bằng chứng',estimated_cost_usd:0,
  due_at:null,risk_text:'Không suy diễn',related_task_id:null,...overrides
});
const createId='10000000-0000-4000-8000-000000000001';
const create=(id,payload,steps,submit=true)=>one(
  'select * from public.create_lumiel_aurelion_plan($1,$2::jsonb,$3::jsonb,$4)',
  [id,JSON.stringify(payload),JSON.stringify(steps),submit]);

// P1-02 và ngân sách: máy chủ chặn kế hoạch rỗng, lệch tổng và vượt trần.
await assert.rejects(create(createId,planPayload(),[]),/at least one valid step/);
await assert.rejects(create(createId,planPayload({estimated_cost_usd:5,budget_cap_usd:10}),[stepPayload()]),/must equal total/);
await assert.rejects(create(createId,planPayload({estimated_cost_usd:5,budget_cap_usd:1}),[stepPayload({estimated_cost_usd:5})]),/exceeds budget/);
// P2-05 (Codex lần 2): vượt đúng 0,01 USD và lẻ cent đều bị chặn phía máy chủ.
await assert.rejects(create(createId,planPayload({estimated_cost_usd:0,budget_cap_usd:0}),[stepPayload({estimated_cost_usd:0.01})]),/must equal total/);
await assert.rejects(create(createId,planPayload({estimated_cost_usd:0.01,budget_cap_usd:0}),[stepPayload({estimated_cost_usd:0.01})]),/exceeds budget/);
await assert.rejects(create(createId,planPayload({estimated_cost_usd:0.001,budget_cap_usd:1}),[stepPayload({estimated_cost_usd:0.001})]),/exact cents/);
assert.equal((await one('select count(*)::int n from public.lumiel_aurelion_plans')).n,0);

// P2-01: một RPC tạo kế hoạch, bước và trình duyệt; thử lại cùng mã không trùng.
const created=await create(createId,planPayload(),[stepPayload()]);
assert.equal(created.status,'waiting_tri_approval');
assert.equal(created.revision,1);
const retried=await create(createId,planPayload(),[stepPayload()]);
assert.equal(retried.id,created.id);
assert.equal((await one('select count(*)::int n from public.lumiel_aurelion_plans')).n,1);
assert.equal((await one('select count(*)::int n from public.lumiel_aurelion_plan_steps')).n,1);
// P2-02: dùng lại mã với nội dung khác phải báo xung đột.
await assert.rejects(create(createId,planPayload({goal:'Mục tiêu khác hẳn'}),[stepPayload()]),/different content/);

// P1-01: không cập nhật trực tiếp kế hoạch, bước hoặc quyết định.
for(const sql of [
  `update public.lumiel_aurelion_plans set goal='Sửa lặng lẽ' where id='${created.id}'`,
  `update public.lumiel_aurelion_plan_steps set title='Sửa lặng lẽ' where plan_id='${created.id}'`,
  `insert into public.lumiel_aurelion_plan_decisions(client_request_id,request_fingerprint,plan_id,decision,plan_revision)
   values(gen_random_uuid(),'x','${created.id}','approved',1)`
]) await assert.rejects(db.exec(sql),error=>error.code==='42501');

const decideId='20000000-0000-4000-8000-000000000001';
const decide=(id,revision,decision,note=null)=>one(
  'select * from public.decide_lumiel_aurelion_plan($1,$2,$3,$4,$5)',
  [created.id,revision,decision,note,id]);
const approved=await decide(decideId,1,'approved','Tri duyệt kế hoạch');
assert.equal(approved.status,'approved');
assert.equal(approved.revision,2);
assert.equal(approved.approved_revision,1);
assert.equal(approved.approved_snapshot.plan.goal,planPayload().goal);
assert.equal(approved.approved_snapshot.steps.length,1);
const approvedRetry=await decide(decideId,1,'approved','Tri duyệt kế hoạch');
assert.equal(approvedRetry.id,created.id);
await assert.rejects(decide(decideId,1,'rejected','Đổi quyết định'),/different content/);

// Sửa sau duyệt qua RPC: tăng revision, rời trạng thái duyệt, snapshot cũ giữ nguyên.
const updateId='30000000-0000-4000-8000-000000000001';
const editedPayload=planPayload({goal:'Mục tiêu đã sửa và cần Tri duyệt lại'});
const edited=await one(
  'select * from public.update_lumiel_aurelion_plan($1,$2,$3,$4::jsonb,$5::jsonb,$6)',
  [created.id,2,updateId,JSON.stringify(editedPayload),JSON.stringify([stepPayload({title:'Nghiên cứu lại hiện trạng'})]),true]);
assert.equal(edited.status,'waiting_tri_approval');
assert.equal(edited.revision,3);
assert.equal(edited.goal,editedPayload.goal);
assert.equal(edited.approved_snapshot.plan.goal,planPayload().goal);
assert.equal(edited.approved_revision,1);
const editedRetry=await one(
  'select * from public.update_lumiel_aurelion_plan($1,$2,$3,$4::jsonb,$5::jsonb,$6)',
  [created.id,2,updateId,JSON.stringify(editedPayload),JSON.stringify([stepPayload({title:'Nghiên cứu lại hiện trạng'})]),true]);
assert.equal(editedRetry.revision,3);
await assert.rejects(one(
  'select * from public.update_lumiel_aurelion_plan($1,$2,$3,$4::jsonb,$5::jsonb,$6)',
  [created.id,2,updateId,JSON.stringify(planPayload({goal:'Nội dung xung đột'})),JSON.stringify([stepPayload()]),true]),/different content/);

// P2-03: yêu cầu sửa, chỉnh sửa đầy đủ rồi trình lại.
const needsRevision=await decide('20000000-0000-4000-8000-000000000002',3,'needs_revision','Bổ sung bước kiểm chứng');
assert.equal(needsRevision.status,'needs_revision');
const revised=await one(
  'select * from public.update_lumiel_aurelion_plan($1,$2,$3,$4::jsonb,$5::jsonb,$6)',
  [created.id,4,'30000000-0000-4000-8000-000000000002',
   JSON.stringify(planPayload({goal:'Mục tiêu sau khi Tri yêu cầu sửa'})),
   JSON.stringify([stepPayload(),stepPayload({title:'Kiểm chứng độc lập',agent_code:'05',agent_name:'VERITIEL',reviewer_code:'01'})]),true]);
assert.equal(revised.status,'waiting_tri_approval');
assert.equal(revised.revision,5);
assert.equal((await one('select count(*)::int n from public.lumiel_aurelion_plan_steps where plan_id=$1',[created.id])).n,2);

// P2-04 (Codex lần 2): revision NULL bị từ chối ở cả sửa và quyết định.
await assert.rejects(one(
  'select * from public.update_lumiel_aurelion_plan($1,$2,$3,$4::jsonb,$5::jsonb,$6)',
  [created.id,null,'30000000-0000-4000-8000-000000000003',
   JSON.stringify(planPayload()),JSON.stringify([stepPayload()]),true]),/valid plan revision/);
await assert.rejects(decide('20000000-0000-4000-8000-000000000005',null,'approved'),/valid plan revision/);

// P1-03 (Codex lần 2): duyệt lần hai không thay thế snapshot lần một.
const approvedAgain=await decide('20000000-0000-4000-8000-000000000006',5,'approved','Tri duyệt phiên bản mới');
assert.equal(approvedAgain.status,'approved');
assert.equal(approvedAgain.approved_revision,5);
assert.equal(approvedAgain.approved_snapshot.plan.goal,'Mục tiêu sau khi Tri yêu cầu sửa');
const approvalSnapshots=await db.query(
  `select plan_revision,approved_snapshot->'plan'->>'goal' goal,
          jsonb_array_length(approved_snapshot->'steps') steps
   from public.lumiel_aurelion_plan_decisions
   where plan_id=$1 and decision='approved' order by plan_revision`,[created.id]);
assert.equal(approvalSnapshots.rows.length,2);
assert.equal(approvalSnapshots.rows[0].plan_revision,1);
assert.equal(approvalSnapshots.rows[0].goal,planPayload().goal);
assert.equal(approvalSnapshots.rows[0].steps,1);
assert.equal(approvalSnapshots.rows[1].plan_revision,5);
assert.equal(approvalSnapshots.rows[1].goal,'Mục tiêu sau khi Tri yêu cầu sửa');
assert.equal(approvalSnapshots.rows[1].steps,2);

// Dữ liệu rỗng lọt vào bằng đường đặc quyền vẫn không trình hoặc duyệt được.
await db.exec('reset role');
const empty=await one(`insert into public.lumiel_aurelion_plans(
  client_request_id,request_fingerprint,title,goal,acceptance_criteria,status,revision)
  values(gen_random_uuid(),'fixture','Kế hoạch rỗng','Mục tiêu rỗng','Nghiệm thu rỗng','draft',0) returning *`);
await setClaims({sub:adminId,email:'admin@example.invalid',aal:'aal2'});
await assert.rejects(one(
  'select * from public.decide_lumiel_aurelion_plan($1,$2,$3,$4,$5)',
  [empty.id,0,'submitted',null,'20000000-0000-4000-8000-000000000003']),/at least one valid step/);
await db.exec(`reset role; update public.lumiel_aurelion_plans set status='waiting_tri_approval',revision=1 where id='${empty.id}'`);
await setClaims({sub:adminId,email:'admin@example.invalid',aal:'aal2'});
await assert.rejects(one(
  'select * from public.decide_lumiel_aurelion_plan($1,$2,$3,$4,$5)',
  [empty.id,1,'approved',null,'20000000-0000-4000-8000-000000000004']),/at least one valid step/);

// Quản trị chưa hai lớp và khách công khai không đọc hoặc ghi được.
await setClaims({sub:adminId,email:'admin@example.invalid',aal:'aal1'});
assert.equal((await one('select count(*)::int n from public.lumiel_aurelion_plans')).n,0);
await assert.rejects(create('10000000-0000-4000-8000-000000000009',planPayload(),[stepPayload()]),/admin required/);
await db.exec('reset role; set role anon');
await assert.rejects(db.exec('select * from public.lumiel_aurelion_plans'),error=>error.code==='42501');
await db.exec('reset role');
assert.ok((await one('select count(*)::int n from public.lumiel_audit_logs')).n>0);
await db.close();
console.log('AURELION Phase 03A integrity, idempotency, edit flow and preview isolation checks passed');
