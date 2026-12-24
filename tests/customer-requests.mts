import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const read=(path:string)=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
const migration=read('supabase/migrations/20261222_lumiel_customer_requests.sql');
const index=read('public/index.html');
const app=read('public/assets/app.js');
const helper=read('scripts/customer_requests.py');
for(const table of ['lumiel_customer_requests','lumiel_customer_request_events']){
  assert.ok(migration.includes('create table if not exists public.'+table),table);
  assert.ok(migration.includes('alter table public.'+table+' enable row level security'),table+' RLS');
  assert.ok(migration.includes('revoke all on public.'+table+' from public, anon, authenticated'),table+' revoke');
  assert.ok(migration.includes('grant all on public.'+table+' to service_role'),table+' service role');
}
assert.ok(migration.includes("status in ('new','processing','waiting_tri_approval','replied','completed','test_closed')"));
assert.ok(migration.includes('security definer'));
assert.ok(migration.includes("errcode='PT429'"));
assert.ok(migration.includes('v_recent_contact >= 3'));
assert.ok(migration.includes('v_recent_global >= 30'));
assert.ok(migration.includes('grant execute on function public.submit_lumiel_customer_request'));
assert.ok(!migration.includes('grant select on public.lumiel_customer_requests to anon'));
assert.ok(index.includes('data-customer-request-form'));
assert.ok(index.includes('name="consent_to_contact" required'));
assert.ok(app.includes('/rest/v1/rpc/submit_lumiel_customer_request'));
assert.ok(app.includes('request_code'));
assert.ok(helper.includes('waiting_tri_approval'));
assert.ok(helper.includes('Không tự gửi cho khách'));
assert.ok(helper.includes('không báo giá'));
console.log('Customer request schema, form and processing safety checks passed');
