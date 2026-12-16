import {wornStar} from './collection.ts'
import {favouriteStars,ownedStarSetting} from './presentation.ts'
import {validStarCount,type StarStage} from './model.ts'

export type ShelfCardInput={name:string;count:number;worn:string|null;favourites:readonly string[];visible:boolean;setting:string;keepsake?:string}
const text=(value:string)=>value.replace(/[<>&"']/g,char=>({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;',"'":'&apos;'})[char]!)
const cardView=(input:ShelfCardInput)=>{
  if(!validStarCount(input.count))throw Error('Collection verification is needed.')
  return {worn:input.visible?wornStar(input.count,input.worn):null,favourites:input.visible?favouriteStars(input.count,input.favourites):[],setting:ownedStarSetting(input.count,input.setting)}
}
export const shelfCardDocument=(input:ShelfCardInput,images:Readonly<Record<string,string>>)=>{
  const view=cardView(input),name=Array.from(input.name).slice(0,32).join(''),fontSize=Math.min(32,640/Math.max(1,Array.from(name).length))
  const image=(id:string,x:number,y:number,size:number)=>{
    const encoded=images[id]
    if(!encoded||!/^data:image\/(?:webp|png|jpeg);base64,[A-Za-z0-9+/=]+$/.test(encoded))throw Error('A jewel image could not be prepared.')
    return `<image href="${encoded}" x="${x}" y="${y}" width="${size}" height="${size}"/>`
  }
  const portrait=view.worn?`<circle cx="400" cy="194" r="93" fill="none" stroke="${view.setting.trim}" opacity=".5"/>${image(view.worn.id,304,98,192)}`:`<circle cx="400" cy="194" r="70" fill="none" stroke="${view.setting.trim}"/><text x="400" y="216" text-anchor="middle" font-family="Georgia,serif" font-size="64" fill="${view.setting.trim}">${text(Array.from(name)[0]?.toUpperCase()??'Y')}</text>`
  const shelf=view.favourites.map((stage,index)=>{const x=400+(index-(view.favourites.length-1)/2)*150;return `<rect x="${x-57}" y="379" width="114" height="124" rx="16" fill="#ffffff08" stroke="${view.setting.trim}" opacity=".8"/>${image(stage.id,x-42,390,84)}<text x="${x}" y="492" text-anchor="middle" font-family="sans-serif" font-size="15" fill="#fff8e8">${text(stage.name)}</text>`}).join('')
  return `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="600" viewBox="0 0 800 600"><rect width="800" height="600" rx="32" fill="${view.setting.paper}"/><rect x="20" y="20" width="760" height="560" rx="20" fill="none" stroke="${view.setting.trim}"/><text x="48" y="62" font-family="Georgia,serif" font-size="26" fill="${view.setting.trim}">ZenPlay · ${view.favourites.length?'My jewel shelf':'My games room'}</text>${portrait}<text x="400" y="324" text-anchor="middle" font-family="Georgia,serif" font-size="${fontSize}" fill="#fff8e8">${text(name)}</text><text x="400" y="351" text-anchor="middle" font-family="sans-serif" font-size="18" fill="${view.setting.trim}">${view.worn?text(view.worn.name)+' · '+text(view.setting.name):'Private games room'}</text>${shelf}${input.keepsake?`<text x="400" y="538" text-anchor="middle" font-family="sans-serif" font-size="15" fill="#fff8e8">Earned emblem · ${text(input.keepsake)}</text>`:''}<text x="400" y="566" text-anchor="middle" font-family="sans-serif" font-size="14" fill="${view.setting.trim}">A little collection, made mine.</text></svg>`
}
// Local download only: no publication, upload or account identifiers.
export const saveShelfCard=async(input:ShelfCardInput,artwork:(stage:StarStage)=>string,stillCurrent:()=>boolean=()=>true)=>{
  const view=cardView(input),stages=[...new Map([...(view.worn?[view.worn]:[]),...view.favourites].map(stage=>[stage.id,stage])).values()]
  const images=Object.fromEntries(await Promise.all(stages.map(async stage=>{
    const response=await fetch(artwork(stage))
    if(!response.ok)throw Error('A jewel image could not be prepared.')
    const blob=await response.blob(),encoded=await new Promise<string>((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(String(reader.result));reader.onerror=reject;reader.readAsDataURL(blob)})
    return [stage.id,encoded]
  })))
  if(!stillCurrent())return false
  const svg=shelfCardDocument(input,images),source=URL.createObjectURL(new Blob([svg],{type:'image/svg+xml;charset=utf-8'}))
  let png:Blob
  try{
    const portrait=await new Promise<HTMLImageElement>((resolve,reject)=>{const image=new Image();image.onload=()=>resolve(image);image.onerror=()=>reject(Error('Your card could not be rendered.'));image.src=source})
    const canvas=document.createElement('canvas');canvas.width=800;canvas.height=600
    const context=canvas.getContext('2d');if(!context)throw Error('Your card could not be rendered.')
    context.drawImage(portrait,0,0)
    png=await new Promise<Blob>((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(blob):reject(Error('Your card could not be rendered.')),'image/png'))
  }finally{URL.revokeObjectURL(source)}
  if(!stillCurrent())return false
  const url=URL.createObjectURL(png),link=document.createElement('a')
  link.href=url;link.download='zenplay-jewel-shelf.png';document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),1000)
  return true
}
