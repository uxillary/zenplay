// Standalone verification using the portable private key, independent of DPAPI.
// Never executes restored SQL or prints the key/database contents.
import {readFile} from 'node:fs/promises'
import {join,resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
import {createHash,createHmac,hkdfSync,timingSafeEqual} from 'node:crypto'
export async function verifyRecoveryCopy(bundle,keyFile){
  const identity=await readFile(keyFile)
  try{
    const secret=identity.toString('utf8').split(/\r?\n/).filter(line=>line&&!line.startsWith('#')).join('\n')
    if(!/^AGE-SECRET-KEY-[A-Z0-9-]+$/.test(secret))throw Error('Recovery key format is invalid')
    const key=Buffer.from(hkdfSync('sha256',Buffer.from(secret),Buffer.from('ZenPlay backup manifest v1'),Buffer.from('manifest authentication'),32))
    try{
      const manifest=JSON.parse(await readFile(join(bundle,'manifest.json'),'utf8'))
      const mac=manifest.mac,payload={...manifest};delete payload.mac
      const expected=createHmac('sha256',key).update(JSON.stringify(payload)).digest('base64')
      if(typeof mac!=='string'||!/^[A-Za-z0-9+/]{43}=$/.test(mac)||!timingSafeEqual(Buffer.from(mac),Buffer.from(expected)))throw Error('Backup authenticity check failed')
      if(manifest.project!=='lwdgvjyodnzmfcdrpsbl'||manifest.format!=='zenplay-age-v1')throw Error('Wrong backup identity')
      const names=['configuration.json.age','database.dump.age','metadata.json.age','roles.sql.age']
      if(Object.keys(manifest.files).sort().join('|')!==names.join('|'))throw Error('Incomplete backup')
      for(const file of names)if(createHash('sha256').update(await readFile(join(bundle,file))).digest('hex')!==manifest.files[file])throw Error('Backup file checksum mismatch')
      return {authenticated:true,encryptedFilesVerified:4,project:manifest.project,createdAt:manifest.createdAt}
    }finally{key.fill(0)}
  }finally{identity.fill(0)}
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  try{
    if(process.argv.length!==4)throw Error('Use: node verify-recovery-copy.mjs BACKUP_FOLDER RECOVERY_KEY_FILE')
    console.log(JSON.stringify(await verifyRecoveryCopy(process.argv[2],process.argv[3])))
  }catch{console.error('Recovery verification failed; do not restore this copy. No private data displayed.');process.exitCode=1}
}
