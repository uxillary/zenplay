import {readFile,writeFile,mkdir,access,readdir} from 'node:fs/promises'
import {join,resolve} from 'node:path'
import {randomUUID} from 'node:crypto'
import {repo,root,project,run,protect} from './free-backup.mjs'
const external='E:\\ZenPlayBackups'
await mkdir(join(root,'keys'),{recursive:true});await mkdir(join(root,'Backups'),{recursive:true})
const settingsFile=join(root,'settings.json')
try{await access(settingsFile);throw Error('Backup already configured; existing keys/settings must not be overwritten')}catch(e){if(e.code!=='ENOENT')throw e}
const ageDir=join(root,'age/age'),keygen=join(ageDir,'age-keygen.exe')
const identity=Buffer.from(run(keygen,[],{label:'Recovery identity generation'}))
try{
  const recipient=run(keygen,['-y'],{input:identity,label:'Public encryption recipient'}).trim()
  if(!/^age1[a-z0-9]+$/.test(recipient))throw Error('Unexpected age recipient')
  await writeFile(join(root,'keys/identity.dpapi'),protect('Protect',identity),{flag:'wx'})
  await writeFile(join(root,'keys/KEEP-PRIVATE-recovery-key.agekey'),identity,{flag:'wx'})
  await writeFile(join(root,'keys/READ-ME.txt'),'The recovery-key.agekey file unlocks both encrypted copies. Save it separately in a password manager or another safe place. Do not put it beside your encrypted backups or paste it into chat. The DPAPI file is for this Windows account only and is not a portable replacement for the recovery key.\r\n')
  await mkdir(external,{recursive:true})
  if((await readdir(external)).length!==0)throw Error('External backup folder is not empty; no contents overwritten')
  const config={format:1,project,repo,node:process.execPath,ownerId:randomUUID(),primary:join(root,'Backups'),secondary:external,
    secondaryVolumeId:(await readFile(join(root,'external-volume-id.txt'),'utf8')).replace(/^\uFEFF/,'').trim(),
    pgBin:join(root,'postgresql/pgsql/bin'),age:join(ageDir,'age.exe'),recipient}
  await writeFile(settingsFile,JSON.stringify(config,null,2)+'\n',{flag:'wx'})
  await writeFile(join(external,'.zenplay-backup-root.json'),JSON.stringify({project,ownerId:config.ownerId},null,2)+'\n',{flag:'wx'})
  await writeFile(join(external,'READ-ME.txt'),'Encrypted ZenPlay backups only. The private recovery key is deliberately stored separately. Use age to decrypt; then follow the ZenPlay recovery runbook. No plaintext database or private key is stored here.\r\n')
  for(const [name,script] of [['Backup now','free-backup.mjs'],['Check restore','restore-check.mjs']])await writeFile(join(root,`${name}.cmd`),`@echo off\r\n"${process.execPath}" "${resolve(repo,'scripts/backup',script)}"\r\npause\r\n`)
  console.log(JSON.stringify({configured:true,primary:config.primary,secondary:external,keyProtectedByWindows:true,recoveryKeyFile:join(root,'keys/KEEP-PRIVATE-recovery-key.agekey'),secretPrinted:false,paidServices:false,liveCheckoutEnabled:false}))
}finally{identity.fill(0)}
