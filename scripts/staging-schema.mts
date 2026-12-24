// Generate SQL for a new, empty staging project only. No network or credentials.
import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
const read = (path:string)=> readFileSync(new URL('../'+path,import.meta.url),'utf8');

export function stagingSchema(){
  const pieces = ['backend','founder_structure','agent_events','tasks'].map(
    name => read('supabase/migrations/20261221_lumiel_'+name+'.sql')
  );
  const start = pieces[0].indexOf('insert into public.lumiel_admin_users(');
  const end = pieces[0].indexOf('insert into public.lumiel_departments(');
  if(start<0 || end<=start) throw Error('Review seed structure before generating SQL');
  pieces[0] = pieces[0].slice(0,start)+pieces[0].slice(end);
  const hardening = read('database/review/phase00.sql');
  if(!/^begin;$/m.test(hardening)||!hardening.trim().endsWith('commit;')) throw Error('Review transaction boundaries');
  pieces.push(hardening.replace(/^begin;$/m,'').replace(/commit;\s*$/,''));
  const sql = pieces.join('\n');
  if(/\S+@\w+\.|insert\s+into\s+(?:public\.)?lumiel_admin_users|^\s*(?:begin|commit|rollback)\s*;/im.test(sql))
    throw Error('Unexpected seed or transaction');
  return `do $guard$
  begin
    if exists(select 1 from pg_class where relnamespace='public'::regnamespace and relkind in ('r','p','v','m','f'))
       or exists(select 1 from auth.users) then
      raise exception 'Staging must be empty';
    end if;
  end $guard$;
  ${sql}`;
}
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href){
  console.log('begin;\n'+stagingSchema()+'\ncommit;');
}
