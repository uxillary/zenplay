// Always creates a temporary PostgreSQL cluster listening only on loopback.
// No production URL, database password or provider operation is accepted.
import {mkdir,readFile,writeFile} from 'node:fs/promises'
import {join,resolve} from 'node:path'
import {randomBytes,randomUUID} from 'node:crypto'
import {createServer} from 'node:net'
import {fileURLToPath} from 'node:url'
import {root,settings,tool,run,decrypt,verifyBundle,fingerprintsSql,removeOwned,postgresEnvBase} from './free-backup.mjs'

const q=value=>'"'+value.replaceAll('"','""')+'"'
const literal=value=>"'"+value.replaceAll("'","''")+"'"
export async function restoreCheck(){
  const config=await settings(),last=JSON.parse(await readFile(join(root,'last-backup.json'),'utf8'))
  if(!/^zenplay-\d{8}T\d{9}Z-[a-f0-9]{8}$/.test(last.backup))throw Error('Invalid backup name')
  const external=join(config.secondary,last.backup)
  let bundle=external,usedExternal=true
  try{await verifyBundle(bundle)}catch{bundle=join(config.primary,last.backup);usedExternal=false;await verifyBundle(bundle)}
  const metadata=JSON.parse(await decrypt(config,join(bundle,'metadata.json.age')))
  if(metadata.project!==config.project)throw Error('Wrong backup project')
  const work=join(root,'restore-checks',randomUUID());await mkdir(work,{recursive:true})
  const cluster=join(work,'cluster'),dump=join(work,'database.dump'),password=randomBytes(32).toString('base64url'),pwFile=join(work,'password')
  const listener=createServer();await new Promise(r=>listener.listen(0,'127.0.0.1',r));const port=listener.address().port;await new Promise(r=>listener.close(r))
  const env={...postgresEnvBase(),PGHOST:'127.0.0.1',PGPORT:String(port),PGUSER:'postgres',PGDATABASE:'zenplay_restore_check',PGPASSWORD:password,PGSSLMODE:'disable',PGCONNECT_TIMEOUT:'5',PGOPTIONS:'-c timezone=UTC'}
  let started=false,report
  const query=command=>run(tool(config,'psql'),['-X','-qAt','-v','ON_ERROR_STOP=1','-c',command],{env,label:'Isolated restore validation'}).trim()
  try{
    await decrypt(config,join(bundle,'database.dump.age'),dump)
    await writeFile(pwFile,password,{mode:0o600})
    run(tool(config,'initdb'),['-D',cluster,'-U','postgres','--pwfile',pwFile,'--auth-host=scram-sha-256','--auth-local=trust','--encoding=UTF8','--locale=C'],{label:'Temporary local database initialization'})
    run(tool(config,'pg_ctl'),['-D',cluster,'-l',join(work,'postgres.log'),'-o',`-h 127.0.0.1 -p ${port} -c max_connections=10`,'-w','start'],{stdio:'ignore',label:'Loopback-only restore database'})
    started=true
    run(tool(config,'createdb'),['--template=template0','zenplay_restore_check'],{env:{...env,PGDATABASE:'postgres'},label:'Temporary restore database creation'})
    const roles=metadata.provider.roles.filter(name=>!name.startsWith('pg_')&&name!=='postgres')
    query(roles.map(name=>`do $$begin if not exists(select 1 from pg_roles where rolname=${literal(name)}) then create role ${q(name)} nologin; end if;end$$;`).join('\n')+`\nalter role service_role bypassrls; drop schema public cascade; create schema extensions; create extension "uuid-ossp" with schema extensions; create extension pgcrypto with schema extensions;`)
    // Production managed-extension services are deliberately not started locally.
    // The exported public/Auth/Storage/migration schemas retain their grants/RLS.
    const {spawnSync}=await import('node:child_process')
    const restored=spawnSync(tool(config,'pg_restore'),['--no-owner','--no-tablespaces','--exit-on-error','--single-transaction','--dbname','zenplay_restore_check',dump],{env,windowsHide:true,encoding:'utf8',timeout:180000})
    if(restored.status!==0){
      await writeFile(join(root,'last-restore-error.txt'),(restored.stderr??'').split('\n').filter(line=>/ERROR:/.test(line)).map(line=>line.slice(0,400)).join('\n'))
      throw Error('Local schema/data restore failed; private diagnostics saved')
    }
    const restoredFacts=JSON.parse(query(fingerprintsSql(metadata.tables)))
    if(JSON.stringify(restoredFacts)!==JSON.stringify(metadata.fingerprints))throw Error('Restored table counts/content do not match the exported snapshot')
    const access=JSON.parse(query(`select jsonb_build_object('browserLedgerRead',has_table_privilege('authenticated','public.support_payments','select'),'browserRetentionExecute',has_function_privilege('authenticated','public.run_commerce_retention(boolean,integer,boolean)','execute'),'ledgerRls',(select relrowsecurity from pg_class where oid='public.support_payments'::regclass),'eventsRls',(select relrowsecurity from pg_class where oid='public.support_payment_events'::regclass));`))
    if(access.browserLedgerRead||access.browserRetentionExecute||!access.ledgerRls||!access.eventsRls)throw Error('Restored access controls do not match the required boundary')
    const recovered=JSON.parse(await decrypt(config,join(bundle,'configuration.json.age')))
    if(!recovered.files['supabase/functions/create-support-checkout/handler.ts'])throw Error('Recovery configuration incomplete')
    report={at:new Date().toISOString(),passed:true,backup:last.backup,restoredFrom:usedExternal?'external-HDD':'local-PC',encryptedBundleVerified:true,
      snapshotTablesVerified:metadata.tables.length,allTableCountsAndContentMatch:true,authUsers:restoredFacts['auth.users'].rows,profiles:restoredFacts['public.private_profiles'].rows,
      payments:restoredFacts['public.support_payments'].rows,events:restoredFacts['public.support_payment_events'].rows,access,
      recoverySourceFiles:Object.keys(recovered.files).length,loopbackOnly:true,productionWritten:false,paidServices:false,liveCheckoutEnabled:false,
      limitations:['Database/schema/data restore check; hosted Supabase Auth service, managed extensions and provider settings need platform reconfiguration during actual disaster recovery.','Save the portable recovery key separately; Windows DPAPI alone cannot recover on another PC.']}
  }finally{
    if(started)run(tool(config,'pg_ctl'),['-D',cluster,'-m','fast','-w','stop'],{stdio:'ignore',label:'Temporary restore database shutdown'})
    await removeOwned(work,join(root,'restore-checks'))
  }
  report.temporaryDatabaseStopped=true;report.temporaryPlaintextRemoved=true
  await writeFile(join(root,'last-restore-check.json'),JSON.stringify(report,null,2)+'\n')
  return report
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  try{console.log(JSON.stringify(await restoreCheck()))}catch(error){console.error(error.message);process.exitCode=1}
}
