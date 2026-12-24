import {readFileSync} from 'node:fs';
// In-memory only. Synthetic auth claims stand in for Supabase Auth.
import {PGlite} from '@electric-sql/pglite';
import {pgcrypto} from '@electric-sql/pglite/contrib/pgcrypto';
import {stagingSchema} from '../scripts/staging-schema.mts';
import assert from 'node:assert/strict';
const db=new PGlite({extensions:{pgcrypto}});
const scalar=async (sql:string)=>Object.values((await db.query<Record<string,unknown>>(sql)).rows[0])[0];
const admin='00000000-0000-4000-8000-000000000001';
await db.exec(`
  create role anon;
  create role authenticated;
  create role service_role bypassrls;
  create schema auth;
  create table auth.users(id uuid primary key);
  create function auth.jwt() returns jsonb language sql as
    $$select current_setting('request.jwt.claims',true)::jsonb$$;
  create function auth.uid() returns uuid language sql as
    $$select (auth.jwt()->>'sub')::uuid$$;
  alter default privileges in schema public grant all on tables to anon,authenticated;
`);
await db.exec("create publication supabase_realtime");
const schema=stagingSchema()+readFileSync(new URL('../database/review/phase01.sql',import.meta.url),'utf8');
const read=(path:string)=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
const productionUpgrade=read('database/review/phase00.sql').split('begin;')[1].split('commit;')[0];
const realtime=read("database/review/phase02.sql");
assert.ok(schema.includes(productionUpgrade));
await db.exec('begin;'+schema.replace(productionUpgrade,()=>read('database/review/production-snapshot.sql')+productionUpgrade)+realtime+'commit;');
// Supabase installs pgcrypto in extensions. Match that layout in memory.
await db.exec('create schema extensions; alter extension pgcrypto set schema extensions;');
await db.exec(read('supabase/migrations/20261222_lumiel_light_council.sql'));
await db.exec(read('supabase/migrations/20261222_lumiel_customer_requests.sql'));
assert.equal(await scalar("select count(*) from lumiel_pre_phase00.lumiel_agents"),13);
assert.equal(await scalar("select has_schema_privilege('anon','lumiel_pre_phase00','usage')"),false);
assert.equal(await scalar('select count(*) from lumiel_admin_users'),0);
await assert.rejects(db.exec(schema),/Staging must be empty/);
await db.exec(`insert into auth.users values ('${admin}');
  insert into lumiel_admin_users(email,role) values ('admin@example.invalid','admin');`);
await db.exec(`update lumiel_admin_users set user_id='${admin}' where role='admin'; set role anon;`);
assert.equal(await scalar('select count(*) from lumiel_agents'),13);
assert.equal(await scalar('select count(*) from lumiel_agent_events_public'),0);
const denied=(sql:string)=>assert.rejects(db.exec(sql),e=>e instanceof Error&&'code' in e&&e.code==='42501');
await denied('select * from lumiel_customer_leads');
await denied('select * from lumiel_agent_events');
const message="insert into lumiel_council_messages(client_request_id,title,body,sender_id) values(gen_random_uuid(),'Fixture','Offline','tri')";
await denied(message);
await denied('select * from lumiel_council_messages');
await denied('select * from lumiel_customer_requests');
const intake="select request_code from submit_lumiel_customer_request('Fixture','email','inbox@example.invalid','other','Offline test','vi',true,'')";
await assert.rejects(db.exec(intake.replace('true','false')),/Consent/);
for(let i=0;i<3;i++)assert.match(String(await scalar(intake)),/^LUM-[0-9]{8}-[A-Z0-9]{6}$/);
await assert.rejects(db.exec(intake),/limit reached/);
for(let i=0;i<27;i++)await db.exec(intake.replace('inbox@','other'+i+'@'));
await assert.rejects(db.exec(intake.replace('inbox@','last@')),/global limit reached/);

await db.exec("insert into lumiel_customer_leads(lead_type,name,contact_email,goal) values ('customer','Demo','demo@example.invalid','Sample')");
await db.exec("reset role; set role authenticated");
for(const [sub,aal,allowed] of [[admin,'aal1',false],[admin.slice(0,-1)+'2','aal2',false],[admin,'aal2',true]]){
  await db.query("select set_config('request.jwt.claims',$1,false)",[JSON.stringify({sub,aal})]);
  assert.equal(await scalar('select count(*) from lumiel_customer_requests'),allowed?30:0);
  assert.equal(Number(await scalar('select count(*) from lumiel_council_members')) > 0,allowed);
  if(!allowed)await denied(message);
  else {
    await db.exec(message);
    assert.equal(await scalar('select count(*) from lumiel_council_messages'),1);
  }
  assert.equal(await scalar('select lumiel_admin_ready()'),allowed);
  assert.equal(await scalar('select count(*) from lumiel_customer_leads'),Number(allowed));
  if(!allowed) await denied("select lumiel_transition(gen_random_uuid(),0,'approved')");
  if(!allowed) await denied("insert into lumiel_tasks(title) values ('Demo')");
}
const assign=(title:string,parent='null',dep='null')=>`insert into lumiel_tasks(title,primary_code,reviewer_code,expected_result,acceptance_criteria,parent_id,depends_on)
 values ('${title}','01','05','report','verified',${parent},${dep})`;
const idOf=(name:string)=>`(select id from lumiel_tasks where title='${name}')`;
const move=(name:string,n:number,state:string,note='')=>db.exec(`select lumiel_transition(${idOf(name)},${n},'${state}','${note}')`);
const signals=async()=>Number(await scalar('select count(*) from lumiel_outbox'));
const before=await signals();
await db.exec("begin;"+assign('Rollback')+";rollback;");
assert.equal(await signals(),before);
await db.exec(assign('Demo'));
assert.ok(await signals()>before);
await denied("insert into lumiel_outbox(topic) values ('office')");
assert.equal(await scalar(`select count(*) from lumiel_audit_logs where actor_id='${admin}' and entity_type='lumiel_tasks'`),1);
await denied("update lumiel_tasks set status='completed'");
await db.exec(assign('Child',idOf('Demo')));
await db.exec(assign('Next','null',idOf('Demo')));
await move('Demo',0,'approved');
await assert.rejects(move('Demo',0,'approved'),/stale/);
await move('Demo',1,'working');
await move('Next',0,'approved');
await assert.rejects(move('Next',1,'working'),/dependency/);
await assert.rejects(move('Demo',2,'completed','report'),/related/);
await move('Child',0,'needs_revision','change');
await move('Child',1,'waiting_approval','fixed');
await move('Child',2,'approved');
await move('Child',3,'working');
await assert.rejects(move('Child',4,'completed'),/missing result/);
await move('Child',4,'completed','done');
await move('Demo',2,'completed','done');
await move('Next',1,'working');
assert.equal(await scalar("select count(*) from lumiel_approvals where decided_by is not null"),4);
assert.equal(await scalar("select count(*) from lumiel_audit_logs where action='transition'"),10);
for(const privilege of ['DELETE','UPDATE','INSERT','TRUNCATE']){
  assert.equal(await scalar(`select has_table_privilege('lumiel_audit_logs','${privilege}')`),false);
}
await db.exec(`insert into lumiel_agent_events(event_type,agent_name,department_code,from_room,to_room,title_public,detail_private,visibility)
  values ('meeting','Demo','01','01','02','Show','Private detail','public'),
         ('meeting','Demo','01','01','02','Hide','Private detail','private')`);
await db.exec('reset role; set role anon');
assert.equal(await signals(),1);
assert.equal(await scalar("select topic from lumiel_outbox"),'office');
await denied('delete from lumiel_outbox');
const events=(await db.query<{title_public:string}>('select * from lumiel_agent_events_public')).rows;
assert.equal(events.length,1);
assert.equal(events[0].title_public,'Show');
assert.ok(!('detail_private' in events[0]));
await denied("insert into lumiel_customer_leads(lead_type,name,contact_email,goal,visibility) values ('customer','Demo','sample@example.invalid','Sample','public')");
const lead="insert into lumiel_customer_leads(lead_type,name,contact_email,goal) values ('customer','Demo','Demo@example.invalid','Sample')";
for(let i=0;i<4;i++) await db.exec(lead);
await assert.rejects(db.exec(lead),e=>e instanceof Error&&'code' in e&&e.code==='PT429');
await db.exec('reset role');
const snapshot=await db.dumpDataDir();
await db.close();
const restored=new PGlite({loadDataDir:snapshot,extensions:{pgcrypto}});
assert.equal((await restored.query<{n:number}>('select count(*) n from lumiel_customer_leads')).rows[0].n,5);
assert.equal((await restored.query<{n:number}>('select count(*) n from lumiel_tasks')).rows[0].n,3);
await restored.close();
console.log('Intake quota and restore of synthetic snapshot passed');
console.log('Local schema, role separation, MFA gate, lead intake and audit passed');
