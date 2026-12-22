// Build a local artifact without production configuration. Never deploy here.
import {cpSync,existsSync,writeFileSync,readFileSync,mkdirSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {join} from 'node:path';

const root=fileURLToPath(new URL('../',import.meta.url));
const {STAGING_REF:ref,STAGING_KEY:key,STAGING_ORIGIN:origin}=process.env;
const prod='jiyfllpjnnuesznwdvgq';
if(!/^[a-z]{20}$/.test(ref||'')||ref===prod) throw Error('Expected a separate staging project');
if(!/^sb_publishable_[a-zA-Z0-9_-]+$/.test(key||'')) throw Error('Expected a publishable key');
if(origin!=='https://staging.lumiel-6wf.pages.dev') throw Error('Unexpected staging site');
const output=join(root,'dist/staging');
if(existsSync(output)) throw Error('Review previous build first. Output directory must be absent');
const backend='https://'+ref+'.supabase.co';
const headers=readFileSync(join(root,'public/_headers'),'utf8').replaceAll(prod,ref);
if(!headers.includes(backend)) throw Error('Review staging CSP');
mkdirSync(output,{recursive:true});
cpSync(join(root,'public'),output,{recursive:true,filter:path=>!path.endsWith('/config.js')&&!path.endsWith('/_headers')});
writeFileSync(join(output,'_headers'),headers);
const config={supabaseUrl:backend,supabaseAnonKey:key};
writeFileSync(join(output,'assets/config.js'),
  'window.LUMIEL_CONFIG = location.origin === '+JSON.stringify(origin)+' ? '+JSON.stringify(config)+' : null;\n');
