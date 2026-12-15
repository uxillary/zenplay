import {wornStar,starAccent,starChapters} from './collection.ts'
import {favouriteStars,ownedStarSetting,starStories} from './presentation.ts'
import {validStarCount,starStages,type StarStage} from './model.ts'
import {formConstellation} from './constellation.ts'

export type ShelfCardInput={name:string;count:number;worn:string|null;favourites:readonly string[];visible:boolean;setting:string;keepsake?:string}
const clean=(value:string)=>Array.from(value).map(char=>{const point=char.codePointAt(0)!;return point>=32&&point<=0x10ffff&&!(point>=0xd800&&point<=0xdfff)&&point!==0xfffe&&point!==0xffff?char:' '}).join('').replace(/\s+/g,' ').trim()
const text=(value:string)=>clean(value).replace(/[<>&"']/g,char=>({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;',"'":'&apos;'})[char]!)
const cardView=(input:ShelfCardInput)=>{
  if(!validStarCount(input.count))throw Error('Collection verification is needed.')
  return {worn:input.visible?wornStar(input.count,input.worn):null,favourites:input.visible?favouriteStars(input.count,input.favourites):[],setting:ownedStarSetting(input.count,input.setting)}
}
export const shelfCardDocument=(input:ShelfCardInput,images:Readonly<Record<string,string>>)=>{
  const view=cardView(input),name=Array.from(clean(input.name)).slice(0,32).join('')||'My games room',letters=Array.from(name)
  const split=letters.length>16?Math.max(letters.slice(0,18).lastIndexOf(' ')>=6?letters.slice(0,18).lastIndexOf(' '):16,1):letters.length
  const lines=[letters.slice(0,split).join('').trim(),letters.slice(split).join('').trim()].filter(Boolean)
  const lineWidth=(line:string)=>Array.from(line).reduce((sum,char)=>sum+(char.codePointAt(0)!>0x2e80?1.5:/[MW@]/.test(char)?1.1:.75),0)
  const fontSize=Math.min(42,300/Math.max(1,...lines.map(lineWidth))),nameBottom=176+(lines.length-1)*(fontSize+8),detailY=nameBottom+48
  const light=starAccent(view.worn)??view.setting.trim
  const constellation=view.worn?formConstellation(input.count,view.worn.id):null
  const constellationRing=constellation?constellation.marks.map((mark,index)=>{
    const previous=constellation.marks[(index+19)%20],x=224+mark.x*122,y=229+mark.y*122,colour=mark.collected?starAccent(mark.stage):view.setting.trim
    return `<line x1="${224+previous.x*122}" y1="${229+previous.y*122}" x2="${x}" y2="${y}" stroke="${view.setting.trim}" stroke-opacity="${mark.collected&&previous.collected ? .6 : .12}" stroke-width=".7"/><g data-constellation-form="${mark.stage.id}" data-collected="${mark.collected}">${mark.selected?`<circle cx="${x}" cy="${y}" r="6.5" fill="none" stroke="${colour}" stroke-opacity=".8"/>`:''}${mark.checkpoint?`<path d="M${x} ${y-4}L${x+4} ${y}L${x} ${y+4}L${x-4} ${y}Z" fill="${mark.collected?colour:'none'}" stroke="${colour}" stroke-opacity="${mark.collected?1:.25}"/>`:`<circle cx="${x}" cy="${y}" r="2.7" fill="${mark.collected?colour:'none'}" stroke="${colour}" stroke-opacity="${mark.collected?1:.25}"/>`}</g>`
  }).join(''):''
  const image=(id:string,x:number,y:number,size:number)=>{
    const encoded=images[id]
    if(!encoded||!/^data:image\/(?:webp|png|jpeg);base64,[A-Za-z0-9+/=]+$/.test(encoded))throw Error('A jewel image could not be prepared.')
    return `<image href="${encoded}" x="${x}" y="${y}" width="${size}" height="${size}" filter="url(#jewel-shadow)"/>`
  }
  const portrait=`<circle cx="224" cy="229" r="143" fill="url(#gem-glow)"/><circle cx="224" cy="229" r="112" fill="#ffffff04" stroke="${light}" stroke-opacity=".3"/><circle cx="224" cy="229" r="104" fill="none" stroke="${view.setting.trim}" stroke-opacity=".15"/>${view.worn?image(view.worn.id,124,129,200):`<text x="224" y="252" text-anchor="middle" font-family="Georgia,serif" font-size="80" fill="${view.setting.trim}">${text(Array.from(name)[0]?.toUpperCase()??'Y')}</text>`}`
  const shelf=view.favourites.map((stage,index)=>{
    const x=400+(index-(view.favourites.length-1)/2)*190,signature=stage.id===view.worn?.id
    return `<ellipse cx="${x}" cy="489" rx="47" ry="7" fill="${view.setting.trim}" opacity=".12"/>${signature?`<circle cx="${x}" cy="442" r="55" fill="none" stroke="${view.setting.trim}" stroke-opacity=".35"/>`:''}${image(stage.id,x-46,396,92)}<text x="${x}" y="519" text-anchor="middle" font-family="Georgia,serif" font-size="18" fill="#fff8e8">${text(stage.name)}</text>${signature?`<circle cx="${x}" cy="532" r="2" fill="${view.setting.trim}"/>`:''}`
  }).join('')
  const chapter=view.worn?starChapters[Math.floor(starStages.indexOf(view.worn)/5)]:null
  const signatureBand=view.worn?`<g data-signature-card="true"><rect x="48" y="389" width="704" height="143" rx="20" fill="${light}" fill-opacity=".035" stroke="${view.setting.trim}" stroke-opacity=".16"/><path d="M400 409L403 418L412 421L403 424L400 433L397 424L388 421L397 418Z" fill="${view.setting.trim}"/><text x="400" y="469" text-anchor="middle" font-family="Georgia,serif" font-size="26" fill="#fff8e8">A little light, all your own.</text><path d="M310 497H386M414 497H490" stroke="${view.setting.trim}" stroke-opacity=".35"/><circle cx="400" cy="497" r="3" fill="${light}"/></g>`:''
  return `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="600" viewBox="0 0 800 600" role="img"><title>${text(name)} · ${view.favourites.length?'My jewel shelf':view.worn?'My signature card':'My games room'}</title><defs><linearGradient id="card-paper" x1="0" y1="0" x2="1" y2="1"><stop stop-color="${view.setting.paper}"/><stop offset="1" stop-color="#101722"/></linearGradient><radialGradient id="gem-glow"><stop stop-color="${light}" stop-opacity=".24"/><stop offset="1" stop-color="${light}" stop-opacity="0"/></radialGradient><filter id="jewel-shadow" x="-30%" y="-30%" width="160%" height="180%"><feDropShadow dx="0" dy="8" stdDeviation="7" flood-color="#000" flood-opacity=".4"/></filter></defs><rect width="800" height="600" rx="32" fill="url(#card-paper)"/><rect x="20" y="20" width="760" height="560" rx="24" fill="none" stroke="${view.setting.trim}" stroke-opacity="${constellation?.complete ? .75 : .45}"/><text x="48" y="61" font-family="Georgia,serif" font-size="23" fill="${view.setting.trim}">ZenPlay</text><text x="752" y="58" text-anchor="end" font-family="sans-serif" font-size="10" letter-spacing="2" fill="${view.setting.trim}">${view.worn?'MY CONSTELLATION':'MY GAMES ROOM'}</text>${constellation?`<text x="752" y="73" text-anchor="end" font-family="sans-serif" font-size="9" letter-spacing="1" fill="${view.setting.trim}">${constellation.complete?'ALL 20 FORMS':constellation.collected+' / 20 FORMS'}</text>`:''}<path d="M48 82H752" stroke="${view.setting.trim}" stroke-opacity=".22"/>${portrait}${constellationRing}<text x="416" y="127" font-family="sans-serif" font-size="10" letter-spacing="2" fill="${view.setting.trim}">A LITTLE MORE ME</text>${lines.map((line,index)=>`<text x="416" y="${176+index*(fontSize+8)}" font-family="Georgia,serif" font-size="${fontSize}" fill="#fff8e8">${text(line)}</text>`).join('')}<text x="416" y="${detailY}" font-family="Georgia,serif" font-size="26" fill="#fff8e8">${view.worn?text(view.worn.name):'Private games room'}</text><text x="416" y="${detailY+25}" font-family="sans-serif" font-size="11" letter-spacing="1" fill="${view.setting.trim}">${chapter?text(chapter)+' · Signature star':text(view.setting.name)}</text>${view.worn?`<text x="416" y="${detailY+52}" font-family="Georgia,serif" font-size="13" font-style="italic" fill="#e8e1d6">${text(starStories[view.worn.id])}</text>`:''}<path d="M48 363H752" stroke="${view.setting.trim}" stroke-opacity=".2"/>${view.favourites.length?`<text x="48" y="385" font-family="sans-serif" font-size="10" letter-spacing="2" fill="${view.setting.trim}">MY FAVOURITES</text>${shelf}`:signatureBand}<text x="48" y="560" font-family="sans-serif" font-size="11" fill="${view.setting.trim}">${text(view.setting.name)}</text>${input.keepsake?`<text x="752" y="560" text-anchor="end" font-family="sans-serif" font-size="11" fill="#e8e1d6">Earned emblem · ${text(Array.from(clean(input.keepsake)).slice(0,50).join(''))}</text>`:''}</svg>`
}
// The preview and download share this exact image. No upload or publication.
export const prepareShelfCard=async(input:ShelfCardInput,artwork:(stage:StarStage)=>string,stillCurrent:()=>boolean=()=>true)=>{
  const view=cardView(input),stages=[...new Map([...(view.worn?[view.worn]:[]),...view.favourites].map(stage=>[stage.id,stage])).values()]
  const images=Object.fromEntries(await Promise.all(stages.map(async stage=>{
    const response=await fetch(artwork(stage))
    if(!response.ok)throw Error('A jewel image could not be prepared.')
    const blob=await response.blob(),encoded=await new Promise<string>((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(String(reader.result));reader.onerror=reject;reader.readAsDataURL(blob)})
    return [stage.id,encoded]
  })))
  if(!stillCurrent())return null
  const svg=shelfCardDocument(input,images),source=URL.createObjectURL(new Blob([svg],{type:'image/svg+xml;charset=utf-8'}))
  let png:Blob
  try{
    const portrait=await new Promise<HTMLImageElement>((resolve,reject)=>{const image=new Image();image.onload=()=>resolve(image);image.onerror=()=>reject(Error('Your card could not be rendered.'));image.src=source})
    const canvas=document.createElement('canvas');canvas.width=1200;canvas.height=900
    const context=canvas.getContext('2d');if(!context)throw Error('Your card could not be rendered.')
    context.drawImage(portrait,0,0,1200,900)
    png=await new Promise<Blob>((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(blob):reject(Error('Your card could not be rendered.')),'image/png'))
  }finally{URL.revokeObjectURL(source)}
  return stillCurrent()?png:null
}
export const downloadShelfCard=(png:Blob)=>{
  const url=URL.createObjectURL(png),link=document.createElement('a')
  link.href=url;link.download='zenplay-jewel-shelf.png';document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),1000)
}
