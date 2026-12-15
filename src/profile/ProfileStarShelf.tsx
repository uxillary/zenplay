import type {ProfileInventory} from './useProfileInventory'
import {favouriteStars} from '../stars/presentation'
import {StarPortrait} from '../stars/StarPortrait'
import type {ShelfCardInput} from '../stars/shelfCard'
import {CollectionCardButton} from './CollectionCardButton'

export const ProfileStarShelf=({inventory,name,keepsake}:{inventory:ProfileInventory;name?:string;keepsake?:string})=>{
  const favourites=favouriteStars(inventory.count,inventory.preferences.favourites)
  const input:ShelfCardInput={name:name??'My games room',count:inventory.count,worn:inventory.worn?.id??null,favourites:favourites.map(stage=>stage.id),visible:inventory.visible,setting:inventory.setting.id,keepsake}
  if(inventory.status!=='verified'||!inventory.visible||!inventory.worn)return null
  return <section className="zp-profile-jewel-shelf" data-profile-jewel-shelf aria-labelledby="profile-jewel-shelf-title">
    <header><h3 id="profile-jewel-shelf-title">{favourites.length?'Your jewel shelf':'Your signature card'}</h3><CollectionCardButton input={input} account={inventory.account} checked={inventory.status==='verified'}/></header>
    {favourites.length?<ol>{favourites.map(stage=><li key={stage.id}><button type="button" data-profile-favourite={stage.id} aria-label={`Wear ${stage.name}`} aria-pressed={inventory.worn?.id===stage.id} onClick={()=>inventory.wear(stage.id)}><StarPortrait stage={stage} small/><strong>{stage.name}</strong><span>{inventory.worn?.id===stage.id?'✓ Wearing':'Wear'}</span></button></li>)}</ol>:null}
  </section>
}
