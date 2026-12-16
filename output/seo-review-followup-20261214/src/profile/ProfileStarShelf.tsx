import {useLayoutEffect,useRef,useState} from 'react'
import type {ProfileInventory} from './useProfileInventory'
import {favouriteStars} from '../stars/presentation'
import {StarPortrait} from '../stars/StarPortrait'
import {saveShelfCard,type ShelfCardInput} from '../stars/shelfCard'
import {starArtworkUrl} from '../stars/artwork'

export const ProfileStarShelf=({inventory,name,keepsake}:{inventory:ProfileInventory;name?:string;keepsake?:string})=>{
  const favourites=favouriteStars(inventory.count,inventory.preferences.favourites)
  const input:ShelfCardInput={name:name??'My games room',count:inventory.count,worn:inventory.worn?.id??null,favourites:favourites.map(stage=>stage.id),visible:inventory.visible,setting:inventory.setting.id,keepsake}
  const key=JSON.stringify([inventory.account,inventory.status,input])
  const current=useRef<string|null>(null),[job,setJob]=useState<string|null>(null),[notice,setNotice]=useState<{key:string;text:string}|null>(null)
  useLayoutEffect(()=>{current.current=key;return()=>{current.current=null}},[key])
  const save=async()=>{
    setJob(key);setNotice(null)
    try{const saved=await saveShelfCard(input,starArtworkUrl,()=>current.current===key);if(saved&&current.current===key)setNotice({key,text:'Card saved locally. It includes your name; share it if you choose.'})}
    catch{if(current.current===key)setNotice({key,text:'Your shelf card could not be saved. Please try again.'})}
    finally{setJob(previous=>previous===key?null:previous)}
  }
  if(inventory.status!=='verified'||!inventory.visible||!favourites.length)return null
  return <section className="zp-profile-jewel-shelf" data-profile-jewel-shelf aria-labelledby="profile-jewel-shelf-title">
    <header><h3 id="profile-jewel-shelf-title">Your jewel shelf</h3><button type="button" data-save-shelf-card disabled={job===key} onClick={()=>void save()}>{job===key?'Saving…':'Save shelf card'}</button></header>
    <ol>{favourites.map(stage=><li key={stage.id}><button type="button" data-profile-favourite={stage.id} aria-label={`Wear ${stage.name}`} aria-pressed={inventory.worn?.id===stage.id} onClick={()=>inventory.wear(stage.id)}><StarPortrait stage={stage} small/><strong>{stage.name}</strong><span>{inventory.worn?.id===stage.id?'✓ Wearing':'Wear'}</span></button></li>)}</ol>
    {notice?.key===key?<p role="status">{notice.text}</p>:null}
  </section>
}
