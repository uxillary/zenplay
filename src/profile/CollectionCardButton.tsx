import {useLayoutEffect,useRef,useState} from 'react'
import {prepareShelfCard,type ShelfCardInput} from '../stars/shelfCard'
import {starArtworkUrl} from '../stars/artwork'
import {wornStar} from '../stars/collection'
import {favouriteStars,ownedStarSetting} from '../stars/presentation'
import {formConstellation} from '../stars/constellation'
import {ShelfCardPreview} from './ShelfCardPreview'

export const CollectionCardButton=({input,account,checked,label='View my card',className}:{input:ShelfCardInput;account:string|null;checked:boolean;label?:string;className?:string})=>{
  const key=JSON.stringify([account,checked,input]),current=useRef<string|null>(null),generation=useRef(0),opener=useRef<HTMLButtonElement>(null)
  const [job,setJob]=useState<string|null>(null),[notice,setNotice]=useState<{key:string;text:string}|null>(null),[preview,setPreview]=useState<{key:string;image:Blob}|null>(null)
  useLayoutEffect(()=>{current.current=key;const version=generation.current;return()=>{current.current=null;generation.current=version+1}},[key])
  if(preview&&preview.key!==key)setPreview(null)
  const previewCard=async()=>{
    const started=generation.current,isCurrent=()=>current.current===key&&generation.current===started
    setJob(key);setNotice(null)
    try{const image=await prepareShelfCard(input,starArtworkUrl,isCurrent);if(image&&isCurrent())setPreview({key,image})}
    catch{if(isCurrent())setNotice({key,text:'Your shelf card could not be prepared. Please try again.'})}
    finally{setJob(previous=>previous===key?null:previous)}
  }
  const worn=wornStar(input.count,input.worn),favourites=favouriteStars(input.count,input.favourites),setting=ownedStarSetting(input.count,input.setting)
  if(!account||!checked||!input.visible||!worn)return null
  return <>
    <button ref={opener} type="button" className={className} data-preview-shelf-card disabled={job===key} onClick={()=>void previewCard()}>{job===key?'Preparing…':label}</button>
    {notice?.key===key?<span className="zp-shelf-card-notice" role="status">{notice.text}</span>:null}
    {preview?.key===key?<ShelfCardPreview image={preview.image} opener={opener} description={`${input.name}'s collection card. ${worn.name} signature star. ${formConstellation(input.count,worn.id)?.collected} of 20 forms collected.${favourites.length?' Favourite jewels: '+favourites.map(stage=>stage.name).join(', ')+'.':''} ${setting.name} display.${input.keepsake?' Earned emblem: '+input.keepsake+'.':''}`} onClose={()=>setPreview(null)}/>:null}
  </>
}
