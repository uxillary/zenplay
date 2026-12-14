// Local, encrypted, owner-authorised backup. No remote database writes, live
// payment calls, uploaded copies, plaintext exports or paid services.
import {spawn, spawnSync} from 'node:child_process'
import {readFile,writeFile,mkdir,readdir,stat,rename,copyFile,rm,open} from 'node:fs/promises'
import {createHash,createHmac,hkdfSync,timingSafeEqual,randomUUID} from 'node:crypto'
import {join,resolve,dirname,sep} from 'node:path'
import {fileURLToPath} from 'node:url'

export const repo=resolve(dirname(fileURLToPath(import.meta.url)),'../..')
export const root=join(process.env.LOCALAPPDATA,'ZenPlayBackup')
export const project='lwdgvjyodnzmfcdrpsbl'
export const sha=bytes=>createHash('sha256').update(bytes).digest('hex')
export const postgresEnvBase=()=>Object.fromEntries(Object.entries(process.env).filter(([name])=>!/^PG/i.test(name)))
export const run=(exe,args,options={})=>{
  const result=spawnSync(exe,args,{cwd:repo,windowsHide:true,encoding:'utf8',maxBuffer:64*1024*1024,timeout:180000,...options})
  if(result.status!==0){
    const error=Error(`${options.label??'Local backup command'} failed; credential/data output withheld`)
    error.diagnostic=(result.stderr??'').split('\n').find(line=>/\b(?:ERROR|FATAL):/.test(line))?.slice(0,300)
    throw error
  }
  return result.stdout
}
export const settings=async()=>{
  const config=JSON.parse(await readFile(join(root,'settings.json'),'utf8'))
  if(config.project!==project||resolve(config.repo).toLowerCase()!==repo.toLowerCase()
    ||resolve(config.primary).toLowerCase()!==resolve(join(root,'Backups')).toLowerCase()
    ||resolve(config.secondary).toLowerCase()!==resolve('E:\\ZenPlayBackups').toLowerCase())throw Error('Backup target configuration changed; review required')
  return config
}
export const tool=(config,name)=>join(config.pgBin,`${name}.exe`)
export const protect=(mode,bytes)=>Buffer.from(run('powershell.exe',['-NoProfile','-NonInteractive','-File',join(repo,'scripts/backup/protect-key.ps1'),'-Mode',mode],{input:Buffer.from(bytes).toString('base64'),label:'Windows key protection'}).trim(),'base64')
export const removeOwned=async(path,parent)=>{
  const full=resolve(path),base=resolve(parent)+sep
  if(!full.startsWith(base)||full===resolve(parent))throw Error('Cleanup target escaped its private directory')
  await rm(full,{recursive:true,force:true})
}
export const encrypt=async(config,bytes,path)=>{
  run(config.age,['--encrypt','--recipient',config.recipient,'--output',path],{input:bytes,label:'age encryption'})
}
export const decrypt=async(config,path,output)=>{
  const identity=protect('Unprotect',await readFile(join(root,'keys/identity.dpapi')))
  try {return run(config.age,['--decrypt','--identity','-',...(output?['--output',output]:[]),path],{input:identity,label:'Authenticated backup decryption'})}
  finally {identity.fill(0)}
}
let authenticationKey
export async function sealManifest(manifest){
  if(!authenticationKey){
    const identity=protect('Unprotect',await readFile(join(root,'keys/identity.dpapi')))
    try{
      const secret=identity.toString('utf8').split(/\r?\n/).filter(line=>line&&!line.startsWith('#')).join('\n')
      if(!/^AGE-SECRET-KEY-[A-Z0-9-]+$/.test(secret))throw Error('Unexpected backup identity format')
      authenticationKey=Buffer.from(hkdfSync('sha256',Buffer.from(secret),Buffer.from('ZenPlay backup manifest v1'),Buffer.from('manifest authentication'),32))
    }finally{identity.fill(0)}
  }
  const payload={...manifest};delete payload.mac
  return createHmac('sha256',authenticationKey).update(JSON.stringify(payload)).digest('base64')
}
const sql=(config,env,command)=>run(tool(config,'psql'),['-X','-qAt','-v','ON_ERROR_STOP=1','-c','set role postgres; '+command],{env,label:'Read-only database inventory'}).trim()
const sourceEnv=config=>{
  const script=run(process.execPath,[join(repo,'node_modules/supabase/dist/supabase.js'),'db','dump','--linked','--project-ref',project,'--schema','public,auth,storage,supabase_migrations','--dry-run','--agent','no'],{label:'Supabase temporary export connection'})
  const env={...postgresEnvBase(),PGSSLMODE:'require',PGCONNECT_TIMEOUT:'20',PGOPTIONS:'-c default_transaction_read_only=on -c statement_timeout=120000'}
  for(const name of ['PGHOST','PGPORT','PGUSER','PGPASSWORD','PGDATABASE']){
    const value=script.match(new RegExp(`^export ${name}="([^\\n]*)"\\s*$`,'m'))?.[1]
    if(!value||/[\r\n]/.test(value))throw Error('Unexpected temporary export connection format')
    env[name]=value.replace(/\\(["\\$`])/g,'$1')
  }
  if(!env.PGHOST.endsWith('.supabase.com')||env.PGDATABASE!=='postgres')throw Error('Unexpected export host')
  return env
}
const quote=name=>'"'+name.replaceAll('"','""')+'"'
export const fingerprintsSql=tables=>tables.length===0?"select '{}'::jsonb;":`select jsonb_object_agg(name,facts) from (${tables.map(t=>{
  const name=`${t.schema}.${t.name}`
  return `select '${name.replaceAll("'","''")}'::text as name,(select jsonb_build_object('rows',count(*),'digest',md5(coalesce(string_agg(row_to_json(x)::text,'' order by row_to_json(x)::text collate "C"),''))) from ${quote(t.schema)}.${quote(t.name)} x) as facts`
}).join(' union all ')}) snapshot_facts;`
const getSnapshot=async(config,env)=>{
  const child=spawn(tool(config,'psql'),['-X','-qAt','-v','ON_ERROR_STOP=1'],{cwd:repo,windowsHide:true,env,stdio:['pipe','pipe','pipe']})
  child.stderr.resume()
  const snapshot=await new Promise((resolveSnapshot,reject)=>{
    const timer=setTimeout(()=>{child.kill();reject(Error('Read-only snapshot timed out'))},25000)
    let text=''
    child.once('error',()=>{clearTimeout(timer);reject(Error('Snapshot connection unavailable'))})
    child.once('exit',()=>{clearTimeout(timer);reject(Error('Snapshot connection closed'))})
    child.stdout.on('data',part=>{text+=part;const value=text.trim();if(/^[0-9A-F]+-[0-9A-F]+-[0-9]+$/i.test(value)){clearTimeout(timer);resolveSnapshot(value)}})
    child.stdin.write('set role postgres; begin isolation level repeatable read read only; select pg_export_snapshot();\n')
  })
  return {snapshot,close:()=>{child.stdin.end('rollback;\n\\q\n')}}
}
const dumpEncrypted=async(config,env,snapshot,path)=>{
  const dump=spawn(tool(config,'pg_dump'),['--role=postgres','--format=custom','--no-tablespaces','--snapshot',snapshot,...['public','auth','storage','supabase_migrations'].flatMap(name=>['--schema',name])],{env,windowsHide:true,stdio:['ignore','pipe','pipe']})
  const age=spawn(config.age,['--encrypt','--recipient',config.recipient,'--output',path],{windowsHide:true,stdio:['pipe','ignore','pipe']})
  dump.stderr.resume();age.stderr.resume();age.stdin.on('error',()=>{})
  dump.stdout.pipe(age.stdin)
  const codes=await Promise.all([dump,age].map(child=>new Promise((r,j)=>{child.once('error',()=>j(Error('Backup export/encryption failed')));child.once('exit',r)})))
  if(codes.some(code=>code!==0))throw Error('Backup export/encryption failed; incomplete ciphertext was not published')
}
const copyTree=async(dir,result)=>{
  for(const entry of await readdir(dir,{withFileTypes:true})){
    if(entry.isSymbolicLink()||entry.name.startsWith('.'))continue
    const path=join(dir,entry.name)
    if(entry.isDirectory())await copyTree(path,result)
    else if(/\.(?:ts|tsx|js|mjs|json|toml|sql|css|md|ps1)$/.test(entry.name))result[path.slice(repo.length+1).replaceAll('\\','/')]=(await readFile(path)).toString('base64')
  }
}
const volumeId=config=>run('powershell.exe',['-NoProfile','-NonInteractive','-Command',`(Get-Volume -DriveLetter '${config.secondary[0]}' -ErrorAction Stop).UniqueId`],{label:'External drive identity check'}).trim()
export async function verifyBundle(path){
  const manifest=JSON.parse(await readFile(join(path,'manifest.json'),'utf8'))
  if(manifest.project!==project||manifest.format!=='zenplay-age-v1')throw Error('Wrong backup identity')
  if(typeof manifest.mac!=='string'||!/^[A-Za-z0-9+/]{43}=$/.test(manifest.mac)||!timingSafeEqual(Buffer.from(manifest.mac),Buffer.from(await sealManifest(manifest))))throw Error('Backup authenticity verification failed')
  if(Object.keys(manifest.files).sort().join('|')!==['configuration.json.age','database.dump.age','metadata.json.age','roles.sql.age'].join('|'))throw Error('Incomplete backup bundle')
  for(const [name,digest] of Object.entries(manifest.files)){
    if(!/^[a-z-]+\.(?:dump|sql|json)\.age$/.test(name)||sha(await readFile(join(path,name)))!==digest)throw Error('Encrypted backup checksum mismatch')
  }
  return manifest
}
const rotate=async(parent)=>{
  const entries=(await readdir(parent,{withFileTypes:true})).filter(e=>e.isDirectory()&&/^zenplay-\d{8}T\d{9}Z-[a-f0-9]{8}$/.test(e.name)).sort((a,b)=>b.name.localeCompare(a.name))
  let verified=0
  for(const entry of entries){
    const path=join(parent,entry.name)
    let manifest
    try{manifest=await verifyBundle(path)}catch{continue} // Do not delete unrecognised/damaged folders.
    verified++
    if(verified>7||Date.now()-Date.parse(manifest.createdAt)>30*86400000)await removeOwned(path,parent)
  }
}
export async function mirror(config){
  try {
    if(volumeId(config)!==config.secondaryVolumeId)throw Error('Wrong external volume')
    const marker=JSON.parse(await readFile(join(config.secondary,'.zenplay-backup-root.json'),'utf8'))
    if(marker.project!==project||marker.ownerId!==config.ownerId)throw Error('External backup folder marker mismatch')
    const entries=(await readdir(config.primary)).filter(name=>/^zenplay-\d{8}T\d{9}Z-[a-f0-9]{8}$/.test(name)).sort().reverse().slice(0,7)
    for(const name of entries){
      const original=join(config.primary,name),manifest=await verifyBundle(original),destination=join(config.secondary,name)
      try{const existing=await verifyBundle(destination);if(JSON.stringify(existing.files)!==JSON.stringify(manifest.files))throw Error('External copy differs');continue}catch{/* A new/partial copy is rebuilt in its owned staging folder. */}
      const temp=join(config.secondary,`.pending-${randomUUID()}`);await mkdir(temp)
      try{
        for(const file of [...Object.keys(manifest.files),'manifest.json'])await copyFile(join(original,file),join(temp,file))
        await verifyBundle(temp)
        try {await stat(destination);throw Error('Existing external backup needs manual inspection')}catch(e){if(e.code!=='ENOENT')throw e}
        await rename(temp,destination)
      }finally{await removeOwned(temp,config.secondary)}
    }
    await rotate(config.secondary)
    return {status:'verified',copies:entries.length}
  }catch{return {status:'pending',reason:'Connect the expected external HDD and run the backup again; local copies remain available.'}}
}
export async function backup(){
  const config=await settings(),lockPath=join(root,'backup.lock')
  let lock
  try{lock=await open(lockPath,'wx')}catch{
    const previous=JSON.parse(await readFile(lockPath,'utf8'))
    let running=true
    try{process.kill(previous.pid,0)}catch(error){if(error.code==='ESRCH')running=false}
    if(running||!Number.isInteger(previous.pid))throw Error('Another backup is running or its lock needs review')
    await rm(lockPath);lock=await open(lockPath,'wx')
  }
  await lock.writeFile(JSON.stringify({pid:process.pid,startedAt:new Date().toISOString()}))
  const stage=join(config.primary,`.pending-${randomUUID()}`)
  let snapshot
  try{
    await mkdir(stage)
    const env=sourceEnv(config);snapshot=await getSnapshot(config,env)
    const transaction=command=>`begin isolation level repeatable read read only; set transaction snapshot '${snapshot.snapshot}'; set local timezone='UTC'; ${command} commit;`
    const tables=JSON.parse(sql(config,env,transaction("select coalesce(jsonb_agg(jsonb_build_object('schema',schemaname,'name',tablename) order by schemaname,tablename),'[]') from pg_tables where schemaname in ('public','auth','storage','supabase_migrations');")))
    if(tables.some(t=>!/^\w+$/.test(t.schema)||!/^\w+$/.test(t.name)))throw Error('Unexpected backup table name')
    const fingerprints=JSON.parse(sql(config,env,transaction(fingerprintsSql(tables))))
    const provider=JSON.parse(sql(config,env,transaction("select jsonb_build_object('serverVersion',current_setting('server_version'),'readOnly',current_setting('transaction_read_only')='on','roles',(select jsonb_agg(rolname) from pg_roles),'extensions',(select jsonb_agg(jsonb_build_object('name',extname,'version',extversion)) from pg_extension),'vaultRows',(select count(*) from vault.secrets),'storageObjects',(select count(*) from storage.objects),'cron',(select jsonb_agg(jsonb_build_object('jobname',jobname,'schedule',schedule,'command',command,'active',active)) from cron.job where jobname='zenplay-commerce-retention'));")))
    if(provider.readOnly!==true)throw Error('Export transaction is not read-only')
    if(provider.vaultRows!==0||provider.storageObjects!==0)throw Error('New Vault/Storage data requires extending this backup before continuing')
    await dumpEncrypted(config,env,snapshot.snapshot,join(stage,'database.dump.age'))
    const roles=run(tool(config,'pg_dumpall'),['--role=postgres','--roles-only','--no-role-passwords'],{env,label:'Password-free role export'})
    await encrypt(config,roles,join(stage,'roles.sql.age'))
    const files={}
    for(const dir of ['src','supabase','scripts'])await copyTree(join(repo,dir),files)
    for(const name of ['package.json','package-lock.json','vite.config.ts','planning/zenplay-2/payment-verification-target.json','planning/zenplay-2/ZP11-BACKUP-RECOVERY.md','planning/zenplay-2/ZP11-RETENTION.md','planning/zenplay-2/ZP11-PAYMENT-ELIGIBILITY.md'])files[name]=(await readFile(join(repo,name))).toString('base64')
    const liveCheckoutEnabled=JSON.parse(sql(config,env,transaction('select to_json(checkout_enabled) from public.commerce_live_control where singleton;')))
    if(typeof liveCheckoutEnabled!=='boolean')throw Error('Cannot record checkout state in the backup snapshot')
    const metadata={project,createdAt:new Date().toISOString(),tables,fingerprints,provider,liveCheckoutEnabled,scope:'Logical application/Auth/Storage metadata and migration history; provider services/settings/secrets are not a running Supabase platform'}
    await encrypt(config,JSON.stringify(metadata),join(stage,'metadata.json.age'))
    await encrypt(config,JSON.stringify({files,secretRecovery:'Reissue provider API/webhook keys and configure server-only test secrets. Local CLI credentials and dotenv files are excluded.'}),join(stage,'configuration.json.age'))
    const manifest={format:'zenplay-age-v1',project,createdAt:metadata.createdAt,recipient:config.recipient,files:{}}
    for(const name of ['database.dump.age','roles.sql.age','metadata.json.age','configuration.json.age'])manifest.files[name]=sha(await readFile(join(stage,name)))
    manifest.mac=await sealManifest(manifest)
    await writeFile(join(stage,'manifest.json'),JSON.stringify(manifest,null,2)+'\n')
    await verifyBundle(stage)
    const name=`zenplay-${metadata.createdAt.replaceAll(/[-:.]/g,'')}-${randomUUID().slice(0,8)}`
    const destination=join(config.primary,name);await rename(stage,destination)
    const external=await mirror(config);await rotate(config.primary)
    const report={at:new Date().toISOString(),status:external.status==='verified'?'complete':'local-complete-external-pending',backup:name,primary:config.primary,secondary:config.secondary,external,encrypted:true,project,liveCheckoutEnabled,paidServices:false}
    await writeFile(join(root,'last-backup.json'),JSON.stringify(report,null,2)+'\n')
    await writeFile(join(root,'last-run.json'),JSON.stringify(report,null,2)+'\n')
    await rm(join(root,'last-backup-error.json'),{force:true})
    return report
  }finally{snapshot?.close();await removeOwned(stage,config.primary);await lock?.close();await rm(lockPath,{force:true})}
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  try{
    const args=process.argv.slice(2)
    if(args.length&&args.join(' ')!=='--mirror-only')throw Error('Unknown backup option')
    const report=args.length?await mirror(await settings()):await backup()
    console.log(JSON.stringify(report))
    if(report.status==='pending'||report.status==='local-complete-external-pending')process.exitCode=2
  }catch{
    const failure={at:new Date().toISOString(),status:'failed',error:'Backup failed; no successful backup claimed. Check tools, sign-in, connectivity and disk space. Private command output withheld.'}
    await writeFile(join(root,'last-backup-error.json'),JSON.stringify(failure,null,2)+'\n')
    await writeFile(join(root,'last-run.json'),JSON.stringify(failure,null,2)+'\n')
    console.error('Backup failed. No successful backup claimed; private command output withheld.');process.exitCode=1
  }
}
