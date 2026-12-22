import {readFileSync} from 'node:fs';
// In-memory only. Synthetic auth claims stand in for Supabase Auth.
import {PGlite} from '@electric-sql/pglite';
import {pgcrypto} from '@electric-sql/pglite/contrib/pgcrypto';
import {stagingSchema} from '../scripts/staging-schema.mjs';
import assert from 'node:assert/strict';
const db=new PGlite({extensions:{pgcrypto}});
const scalar=async sql=>Object.values((await db.query(sql)).rows[0])[0];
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
const schema=stagingSchema();
const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
const productionUpgrade=read('database/review/phase00.sql').split('begin;')[1].split('commit;')[0];
assert.ok(schema.includes(productionUpgrade));
await db.exec('begin;'+schema.replace(productionUpgrade,()=>read('database/review/production-snapshot.sql')+productionUpgrade)+'commit;');
assert.equal(await scalar("select count(*) from lumiel_pre_phase00.lumiel_agents"),13);
assert.equal(await scalar("select has_schema_privilege('anon','lumiel_pre_phase00','usage')"),false);
assert.equal(await scalar('select count(*) from lumiel_admin_users'),0);
await assert.rejects(db.exec(schema),/Staging must be empty/);
await db.exec(`insert into auth.users values ('${admin}');
  insert into lumiel_admin_users(email,role) values ('admin@example.invalid','admin');`);
await db.exec(`update lumiel_admin_users set user_id='${admin}' where role='admin'; set role anon;`);
assert.equal(await scalar('select count(*) from lumiel_agents'),13);
assert.equal(await scalar('select count(*) from lumiel_agent_events_public'),0);
const denied=sql=>assert.rejects(db.exec(sql),e=>e.code==='42501');
await denied('select * from lumiel_customer_leads');
await denied('select * from lumiel_agent_events');
await db.exec("insert into lumiel_customer_leads(lead_type,name,contact_email,goal) values ('customer','Demo','demo@example.invalid','Sample')");
await db.exec("reset role; set role authenticated");
for(const [sub,aal,allowed] of [[admin,'aal1',false],[admin.slice(0,-1)+'2','aal2',false],[admin,'aal2',true]]){
  await db.query("select set_config('request.jwt.claims',$1,false)",[JSON.stringify({sub,aal})]);
  assert.equal(await scalar('select lumiel_admin_ready()'),allowed);
  assert.equal(await scalar('select count(*) from lumiel_customer_leads'),Number(allowed));
  if(!allowed) await denied("insert into lumiel_tasks(title) values ('Demo')");
}
await db.exec("insert into lumiel_tasks(title) values ('Demo')");
assert.equal(await scalar(`select count(*) from lumiel_audit_logs where actor_id='${admin}' and entity_type='lumiel_tasks'`),1);
for(const privilege of ['DELETE','UPDATE','INSERT','TRUNCATE']){
  assert.equal(await scalar(`select has_table_privilege('lumiel_audit_logs','${privilege}')`),false);
}
await db.exec(`insert into lumiel_agent_events(event_type,agent_name,department_code,from_room,to_room,title_public,detail_private,visibility)
  values ('meeting','Demo','01','01','02','Show','Private detail','public'),
         ('meeting','Demo','01','01','02','Hide','Private detail','private')`);
await db.exec('reset role; set role anon');
const events=(await db.query('select * from lumiel_agent_events_public')).rows;
assert.equal(events.length,1);
assert.equal(events[0].title_public,'Show');
assert.ok(!('detail_private' in events[0]));
await denied("insert into lumiel_customer_leads(lead_type,name,contact_email,goal,visibility) values ('customer','Demo','sample@example.invalid','Sample','public')");
const lead="insert into lumiel_customer_leads(lead_type,name,contact_email,goal) values ('customer','Demo','Demo@example.invalid','Sample')";
for(let i=0;i<4;i++) await db.exec(lead);
await assert.rejects(db.exec(lead),e=>e.code==='PT429');
await db.exec('reset role');
const snapshot=await db.dumpDataDir();
await db.close();
const restored=new PGlite({loadDataDir:snapshot,extensions:{pgcrypto}});
assert.equal((await restored.query('select count(*) n from lumiel_customer_leads')).rows[0].n,5);
assert.equal((await restored.query('select count(*) n from lumiel_tasks')).rows[0].n,1);
await restored.close();
console.log('Intake quota and restore of synthetic snapshot passed');
console.log('Local schema, role separation, MFA gate, lead intake and audit passed');
