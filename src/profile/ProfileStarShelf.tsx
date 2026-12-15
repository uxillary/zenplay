import {useLayoutEffect,useRef,useState} from 'react'
import type {ProfileInventory} from './useProfileInventory'
import {favouriteStars} from '../stars/presentation'
import {StarPortrait} from '../stars/StarPortrait'
import {prepareShelfCard,type ShelfCardInput} from '../stars/shelfCard'
import {starArtworkUrl} from '../stars/artwork'
import {ShelfCardPreview} from './ShelfCardPreview'
import {formConstellation} from '../stars/constellation'

export const ProfileStarShelf=({inventory,name,keepsake}:{inventory:ProfileInventory;name?:string;keepsake?:string})=>{
  const favourites=favouriteStars(inventory.count,inventory.preferences.favourites)
  const input:ShelfCardInput={name:name??'My games room',count:inventory.count,worn:inventory.worn?.id??null,favourites:favourites.map(stage=>stage.id),visible:inventory.visible,setting:inventory.setting.id,keepsake}
  const key=JSON.stringify([inventory.account,inventory.status,input])
  const current=useRef<string|null>(null),[job,setJob]=useState<string|null>(null),[notice,setNotice]=useState<{key:string;text:string}|null>(null)
  const [preview,setPreview]=useState<{key:string;image:Blob}|null>(null)
  const generation=useRef(0),opener=useRef<HTMLButtonElement>(null)
  useLayoutEffect(()=>{current.current=key;const version=generation.current;return()=>{current.current=null;generation.current=version+1}},[key])
  if(preview&&preview.key!==key)setPreview(null)
  const previewCard=async()=>{
    const started=generation.current,isCurrent=()=>current.current===key&&generation.current===started
    setJob(key);setNotice(null)
    try{const image=await prepareShelfCard(input,starArtworkUrl,isCurrent);if(image&&isCurrent())setPreview({key,image})}
    catch{if(isCurrent())setNotice({key,text:'Your shelf card could not be prepared. Please try again.'})}
    finally{setJob(previous=>previous===key?null:previous)}
  }
  if(inventory.status!=='verified'||!inventory.visible||!favourites.length)return null
  return <section className="zp-profile-jewel-shelf" data-profile-jewel-shelf aria-labelledby="profile-jewel-shelf-title">
    <header><h3 id="profile-jewel-shelf-title">Your jewel shelf</h3><button ref={opener} type="button" data-preview-shelf-card disabled={job===key} onClick={()=>void previewCard()}>{job===key?'Preparing…':'View my card'}</button></header>
    <ol>{favourites.map(stage=><li key={stage.id}><button type="button" data-profile-favourite={stage.id} aria-label={`Wear ${stage.name}`} aria-pressed={inventory.worn?.id===stage.id} onClick={()=>inventory.wear(stage.id)}><StarPortrait stage={stage} small/><strong>{stage.name}</strong><span>{inventory.worn?.id===stage.id?'✓ Wearing':'Wear'}</span></button></li>)}</ol>
    {notice?.key===key?<p role="status">{notice.text}</p>:null}
    {preview?.key===key?<ShelfCardPreview image={preview.image} opener={opener} description={`${input.name}'s collection card. ${inventory.worn?.name} signature star. ${formConstellation(inventory.count,inventory.worn?.id??null)?.collected} of 20 forms collected. Favourite jewels: ${favourites.map(stage=>stage.name).join(', ')}. ${inventory.setting.name} display.${keepsake?' Earned emblem: '+keepsake+'.':''}`} onClose={()=>setPreview(null)}/>:null}
  </section>
}
