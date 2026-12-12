import {strict as assert} from 'node:assert'
import {readFile,writeFile,mkdir,copyFile} from 'node:fs/promises'
import {join} from 'node:path'
import {randomUUID} from 'node:crypto'
import {root,settings,run,decrypt,verifyBundle,removeOwned,sha,mirror} from './free-backup.mjs'
import {verifyRecoveryCopy} from './verify-recovery-copy.mjs'
const config=await settings(),last=JSON.parse(await readFile(join(root,'last-backup.json'),'utf8'))
const bundle=join(config.secondary,last.backup),manifest=await verifyBundle(bundle)
const work=join(root,'encryption-checks',randomUUID());await mkdir(work,{recursive:true})
try{
  const target=join(bundle,'metadata.json.age'),plain=await decrypt(config,target)
  const recovered=run(config.age,['--decrypt','--identity',join(root,'keys/KEEP-PRIVATE-recovery-key.agekey'),target],{label:'Portable recovery-key check'})
  assert.equal(plain,recovered)
  assert.equal((await verifyRecoveryCopy(bundle,join(root,'keys/KEEP-PRIVATE-recovery-key.agekey'))).authenticated,true)
  const other=run(join(root,'age/age/age-keygen.exe'),[],{label:'Disposable test identity'})
  assert.throws(()=>run(config.age,['--decrypt','--identity','-',target],{input:other,label:'Wrong-key rejection check'}))
  const corrupt=Buffer.from(await readFile(target));corrupt[corrupt.length-1]^=1
  const tampered=join(work,'tampered.age');await writeFile(tampered,corrupt)
  assert.throws(()=>run(config.age,['--decrypt','--identity',join(root,'keys/KEEP-PRIVATE-recovery-key.agekey'),tampered],{label:'Tampered-ciphertext rejection check'}))
  const damagedBundle=join(work,'damaged');await mkdir(damagedBundle)
  for(const file of [...Object.keys(manifest.files),'manifest.json'])await copyFile(join(bundle,file),join(damagedBundle,file))
  await writeFile(join(damagedBundle,'metadata.json.age'),corrupt)
  await assert.rejects(verifyBundle(damagedBundle))
  const forged={...manifest,files:{...manifest.files,'metadata.json.age':sha(corrupt)}}
  await writeFile(join(damagedBundle,'manifest.json'),JSON.stringify(forged))
  await assert.rejects(verifyBundle(damagedBundle))
  assert.equal((await mirror({...config,secondaryVolumeId:'not-the-approved-volume'})).status,'pending')
  await assert.rejects(removeOwned(root,work))
  const report={at:new Date().toISOString(),portableRecoveryKeyWorks:true,portableAuthenticityVerificationWorks:true,wrongKeyRejected:true,tamperedCiphertextRejected:true,damagedCopyRejected:true,forgedManifestRejected:true,wrongExternalVolumeRejected:true,outsideCleanupTargetRejected:true,secretPrinted:false}
  await writeFile(join(root,'last-encryption-check.json'),JSON.stringify(report,null,2)+'\n')
  console.log(JSON.stringify(report))
}finally{await removeOwned(work,join(root,'encryption-checks'))}
