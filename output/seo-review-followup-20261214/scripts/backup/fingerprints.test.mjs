// Loopback-only PostgreSQL: preserve the backup format beyond the 50-table limit.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile,mkdir,rm} from 'node:fs/promises'
import {spawnSync} from 'node:child_process'
import {createServer} from 'node:net'
import {resolve,join,sep} from 'node:path'
import {fingerprintsSql} from './free-backup.mjs'
test('backup fingerprints support 51 tables and retain the earlier JSON format',async()=>{
 const work=resolve('node_modules/.tmp/backup-fingerprints-'+crypto.randomUUID())
 assert(work.startsWith(resolve('node_modules/.tmp')+sep));await mkdir(work,{recursive:true})
 const {pgBin}=JSON.parse(await readFile(join(process.env.LOCALAPPDATA,'ZenPlayBackup/settings.json'),'utf8'))
 const listener=createServer();await new Promise(r=>listener.listen(0,'127.0.0.1',r));const port=listener.address().port;await new Promise(r=>listener.close(r))
 const env={...Object.fromEntries(Object.entries(process.env).filter(([key])=>!/^PG/i.test(key))),PGHOST:'127.0.0.1',PGPORT:String(port),PGUSER:'postgres',PGDATABASE:'postgres',PGSSLMODE:'disable'}
 const run=(name,args,options={})=>{const r=spawnSync(join(pgBin,name+'.exe'),args,{encoding:'utf8',windowsHide:true,...options});assert.equal(r.status,0,r.stderr);return(r.stdout??'').trim()}
 const query=sql=>run('psql',['-X','-qAt','-v','ON_ERROR_STOP=1'],{env,input:sql})
 let started=false
 try{
  run('initdb',['-D',join(work,'cluster'),'-U','postgres','--auth=trust','--encoding=UTF8','--locale=C'])
  run('pg_ctl',['-D',join(work,'cluster'),'-l',join(work,'postgres.log'),'-o',`-h 127.0.0.1 -p ${port}`,'-w','start'],{stdio:'ignore'});started=true
  const tables=Array.from({length:51},(_,i)=>({schema:'public',name:'fixture_'+i}))
  query(tables.map(t=>`create table public.${t.name}(id integer,value text);`).join('\n'))
  query("insert into public.fixture_0 values(2,null),(1,'test');insert into public.fixture_1 values(3,'other');")
  const result=JSON.parse(query(fingerprintsSql(tables)))
  assert.equal(Object.keys(result).length,51);assert.equal(result['public.fixture_0'].rows,2);assert.equal(result['public.fixture_1'].rows,1);assert.equal(result['public.fixture_50'].rows,0)
  const legacy=`select jsonb_build_object('public.fixture_0',(select jsonb_build_object('rows',count(*),'digest',md5(coalesce(string_agg(row_to_json(x)::text,'' order by row_to_json(x)::text collate "C"),''))) from public.fixture_0 x),'public.fixture_1',(select jsonb_build_object('rows',count(*),'digest',md5(coalesce(string_agg(row_to_json(x)::text,'' order by row_to_json(x)::text collate "C"),''))) from public.fixture_1 x));`
  assert.equal(query(fingerprintsSql(tables.slice(0,2))),query(legacy),'Existing backup/restore fingerprint format must stay identical')
  assert.equal(query(fingerprintsSql([])),'{}')
 }finally{
  if(started)run('pg_ctl',['-D',join(work,'cluster'),'-m','fast','-w','stop'],{stdio:'ignore'})
  assert(work.startsWith(resolve('node_modules/.tmp')+sep));await rm(work,{recursive:true,force:true,maxRetries:10,retryDelay:100})
 }
})
