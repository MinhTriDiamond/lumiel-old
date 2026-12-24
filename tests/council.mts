
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';

const read=(path:string)=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
const migration=read('supabase/migrations/20261222_lumiel_light_council.sql');
const admin=read('public/admin.html');
const council=read('public/assets/council.js');

for(const table of [
  'lumiel_council_members','lumiel_council_messages','lumiel_council_recipients',
  'lumiel_council_replies','lumiel_council_attachments'
]){
  assert.ok(migration.includes('create table if not exists public.'+table),table);
  assert.ok(migration.includes('alter table public.'+table+' enable row level security'),table+' RLS');
  assert.ok(migration.includes('revoke all on public.'+table+' from anon, authenticated'),table+' revoke');
  assert.ok(migration.includes('grant all on public.'+table+' to service_role'),table+' service role');
}
for(const member of ['tri','angel_claude','angel_gpt','codex','aurelion']){
  assert.ok(migration.includes("'"+member+"'"),member);
}
assert.ok(migration.includes('client_request_id uuid not null unique'));
assert.ok(migration.includes('public.is_lumiel_admin()'));
assert.ok(!migration.includes('grant select on public.lumiel_council_messages to anon'));
assert.ok(admin.includes('Phòng họp Hội đồng Ánh Sáng'));
assert.ok(admin.includes('value="angel_claude" checked'));
assert.ok(admin.includes('value="angel_gpt" checked'));
assert.ok(admin.includes('value="codex" checked'));
assert.ok(!council.includes('innerHTML'));
assert.ok(council.includes('textContent'));
assert.ok(council.includes('crypto.randomUUID()'));
console.log('Light Council schema and interface safety checks passed');
