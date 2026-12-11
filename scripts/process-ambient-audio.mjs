import { mkdir,readFile,writeFile,stat } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { atmospheres } from '../src/audio/atmospheres.ts'
import { atmospherePCM,ambientRate,ambientDuration } from './ambient-recipes.mjs'

const source=new URL('../assets/source/audio/quiet-places/',import.meta.url),output=new URL('../public/audio/ambient/quiet-places/',import.meta.url)
await mkdir(source,{recursive:true});await mkdir(output,{recursive:true})
const hash=data=>createHash('sha256').update(data).digest('hex')
const immutable=async(file,data)=>{let previous;try{previous=await readFile(file)}catch(error){if(error.code!=='ENOENT')throw error}if(previous&&!previous.equals(data))throw Error(`Preserved master differs: ${file.pathname}; use a new revision`);if(!previous)await writeFile(file,data)}
const entries=[]
let previousManifest
try { previousManifest=JSON.parse(await readFile(new URL('provenance.json',source),'utf8')) } catch(error) { if(error.code!=='ENOENT')throw error }
for(const atmosphere of atmospheres) {
  const pcm=atmospherePCM(atmosphere.id),frames=pcm[0].length,wav=Buffer.alloc(44+frames*6)
  wav.write('RIFF');wav.writeUInt32LE(wav.length-8,4);wav.write('WAVEfmt ',8);wav.writeUInt32LE(16,16);wav.writeUInt16LE(1,20);wav.writeUInt16LE(2,22);wav.writeUInt32LE(ambientRate,24);wav.writeUInt32LE(ambientRate*6,28);wav.writeUInt16LE(6,32);wav.writeUInt16LE(24,34);wav.write('data',36);wav.writeUInt32LE(frames*6,40)
  let peak=0,squared=0,seam=0
  for(let i=0;i<frames;i++)for(let channel=0;channel<2;channel++){const value=pcm[channel][i];peak=Math.max(peak,Math.abs(value));squared+=value*value;wav.writeIntLE(Math.round(value*8388607),44+(i*2+channel)*3,3)}
  for(const channel of pcm)seam=Math.max(seam,Math.abs(channel.at(-1)-channel[0]))
  if(peak>.5)throw Error('Ambient master peak exceeds −6 dBFS')
  const master=new URL(`${atmosphere.id}-v1.wav`,source);await immutable(master,wav)
  const deliveries=[]
  for(const [format,codec,bitrate] of [['opus','libopus','64k'],['mp3','libmp3lame','96k']]) {
    const file=new URL(`${atmosphere.id}-v1.${format}`,output)
    const previous=previousManifest?.entries.find(entry=>entry.id===atmosphere.id&&entry.sha256===hash(wav))?.deliveries.find(item=>item.file.endsWith(`.${format}`))
    if(previous) { try { const existing=await readFile(file);if(existing.length<=1000000&&hash(existing)===previous.sha256){deliveries.push(previous);continue} } catch(error) { if(error.code!=='ENOENT')throw error } }
    const args=['-y','-hide_banner','-loglevel','error','-i',fileURLToPath(master),'-map_metadata','-1','-ac','2','-ar','48000','-c:a',codec,'-b:a',bitrate,...(format==='opus'?['-vbr','on','-application','audio']:[]),fileURLToPath(file)]
    const encoded=spawnSync('ffmpeg',args,{windowsHide:true,encoding:'utf8'});if(encoded.status!==0)throw Error(encoded.stderr||'FFmpeg unavailable')
    const bytes=(await stat(file)).size;if(bytes>1000000)throw Error('Delivery exceeds 1 MB')
    deliveries.push({file:`/audio/ambient/quiet-places/${atmosphere.id}-v1.${format}`,bytes,sha256:hash(await readFile(file)),command:`ffmpeg ${args.join(' ')}`})
  }
  entries.push({id:atmosphere.id,master:`${atmosphere.id}-v1.wav`,duration:ambientDuration,sampleRate:ambientRate,bitDepth:24,channels:2,bytes:wav.length,sha256:hash(wav),peakDbfs:20*Math.log10(peak),rmsDbfs:20*Math.log10(Math.sqrt(squared/(frames*2))),seamDelta:seam,deliveries})
}
await immutable(new URL('ambient-recipes.mjs',source),await readFile(new URL('./ambient-recipes.mjs',import.meta.url)))
await writeFile(new URL('provenance.json',source),JSON.stringify({pack:'quiet-places',creator:'Codex for ZenPlay',date:'2026-12-11',rights:'Original deterministic procedural synthesis for ZenPlay; no third-party recordings or samples',recipeSha256:hash(await readFile(new URL('./ambient-recipes.mjs',import.meta.url))),method:'Seeded filtered stereo noise, irregular rainfall patters / distant sparse insect chorus; 3-second equal-power circular seam',reviewStatus:'ZP08B owner listening acceptance pending',entries},null,2)+'\n')
console.log(JSON.stringify(entries.map(({id,peakDbfs,rmsDbfs,deliveries})=>({id,peakDbfs,rmsDbfs,deliveries})),null,2))
