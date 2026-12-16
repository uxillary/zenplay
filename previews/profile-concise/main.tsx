import { useRef, useState, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import { starStages } from '../../src/stars/model'
import './preview.css'

const art = import.meta.glob('../../src/stars/artwork/*.webp', {eager:true,query:'?url',import:'default'}) as Record<string,string>
const jewel = (id:string) => art[`../../src/stars/artwork/${id}.webp`]
const icons:Record<string,ReactNode> = {
  collection:<><path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-3-5.6 3 1.1-6.2L3 9.6l6.2-.9Z"/></>,
  showcase:<><circle cx="12" cy="8" r="3"/><path d="M5 21v-3a7 7 0 0 1 14 0v3"/></>,
  account:<><path d="m12 3 8 3v6c0 4-8 9-8 9s-8-5-8-9V6Z"/><path d="m8 12 3 3 5-6"/></>,
  games:<><rect x="6" y="3" width="13" height="18" rx="2"/><path d="M3 6v12m7-6 3-4 3 4-3 4Z"/></>,
  calendar:<><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 2v6m10-6v6M3 11h18m-13 5h2m4 0h2"/></>,
  book:<><path d="M12 5v16M3 4c4-1 7-1 9 1 2-2 5-2 9-1v15c-4-1-7-1-9 2-2-3-5-3-9-2Z"/></>,
  arrow:<path d="M4 12h16m-6-6 6 6-6 6"/>,
  edit:<><path d="m15 4 5 5M4 20l5-1L21 7l-5-5L4 14Z"/></>,
}
function Icon({name}:{name:string}){return <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{icons[name]}</svg>}
export default function App(){
 const [tab,setTab]=useState('collection'),[populated,setPopulated]=useState(false),[phone,setPhone]=useState(false),[light,setLight]=useState(false)
 const [modal,setModal]=useState<string|null>(null),[name,setName]=useState(''),[worn,setWorn]=useState('peridot'),[selected,setSelected]=useState('amber'),[consent,setConsent]=useState(false),[shareStars,setShareStars]=useState(false),[shareCollections,setShareCollections]=useState(false),[publicName,setPublicName]=useState(''),[notice,setNotice]=useState('')
 const dialog=useRef<HTMLDialogElement>(null),opener=useRef<HTMLElement|null>(null)
 const open=(view:string)=>{opener.current=document.activeElement as HTMLElement;setModal(view);dialog.current?.showModal()}
 const close=()=>{dialog.current?.close();setModal(null);opener.current?.focus()}
 const demo=()=>setNotice('Preview only · no changes to your account or purchases.')
 const stage=starStages.find(item=>item.id===selected)!
 const starCount=populated?3:0
 return <div className={(light?'light ':'')+(phone?'phone-mode':'')}>
  <div className="study-bar"><strong>Preview · sample data</strong><div><button onClick={()=>{setPopulated(!populated);setNotice('')}}>{populated?'Collected':'First visit'}</button><button className="phone-toggle" aria-pressed={phone} onClick={()=>setPhone(!phone)}>{phone?'Full width':'Phone'}</button><button onClick={()=>setLight(!light)}>{light?'Dark':'Light'}</button></div></div>
  <div className="preview-app">
   <header className="site-header"><a href="#" onClick={event=>{event.preventDefault();demo()}} className="brand"><img src="/icons/brand-mark.svg" width="34" height="34" alt=""/><span>ZenPlay</span></a><nav aria-label="Main navigation"><button onClick={demo}><Icon name="games"/><span>Games</span></button><button onClick={demo}><Icon name="calendar"/><span>Daily Table</span></button><button onClick={demo}><Icon name="book"/><span>Discover</span></button></nav><button className="menu" onClick={demo}>☰ <span>Menu</span></button></header>
   <main><div className="page-title"><h1>Profile</h1><span><Icon name="account"/>Private by default</span></div>
    <div className="profile-layout"><aside className="identity"><div className={'avatar '+(populated?'jewel-avatar':'')}>{populated?<img src={jewel(worn)} alt=""/>:<span>{name.slice(0,1).toUpperCase()||'Z'}</span>}</div><div className="identity-name"><h2>{name||(populated?'Alex':'Your quiet corner')}</h2><button className="text-button" onClick={()=>open('edit')}>{name||populated?'Edit profile':'Add your name'} <Icon name="edit"/></button></div>{populated?<div className="identity-meta">3 star forms · 2 accessories</div>:null}</aside>
    <div className="workspace"><div className="tabs" role="tablist" aria-label="Profile views">{['collection','showcase','account'].map((item,i)=><button id={`tab-${item}`} key={item} role="tab" aria-selected={tab===item} aria-controls={`panel-${item}`} tabIndex={tab===item?0:-1} onClick={()=>{setTab(item);setNotice('')}} onKeyDown={event=>{if(['ArrowLeft','ArrowRight','Home','End'].includes(event.key)){event.preventDefault();const next=event.key==='Home'?0:event.key==='End'?2:(i+(event.key==='ArrowRight'?1:2))%3;const value=['collection','showcase','account'][next];setTab(value);document.getElementById(`tab-${value}`)?.focus()}}}><Icon name={item}/><span>{item==='collection'?'Collection':item==='showcase'?'Showcase':'Account'}</span></button>)}</div>
     <section role="tabpanel" id={`panel-${tab}`} aria-labelledby={`tab-${tab}`} tabIndex={0}>
      {tab==='collection'?<>
       <div className="section-title"><h2>Your collection</h2><button className="text-button" onClick={()=>open('restore')}><Icon name="account"/> Check</button></div>
       {populated?<><div className="section-caption"><span>Star wardrobe</span><small>Choose a form to wear</small></div><div className="owned-stars">{starStages.slice(0,3).map(item=><button key={item.id} aria-pressed={worn===item.id} onClick={()=>setWorn(item.id)}><img src={jewel(item.id)} alt=""/><strong>{item.name}</strong><small>{worn===item.id?'✓ Wearing':'Wear'}</small></button>)}</div><div className="section-caption"><span>Accessories</span><small>Earned by playing · free</small></div><div className="accessories"><button onClick={demo}><img src="/rewards/laurel-back.svg" alt=""/><span>Laurel card back<small>✓ In use</small></span></button><button onClick={demo}><img src="/rewards/compass-back.svg" alt=""/><span>Compass card back<small>Equip</small></span></button></div><button className="explore-row" onClick={()=>open('stars')}><img src={jewel('aquamarine')} alt=""/><span>Discover more stars<small>20 forms · optional decoration</small></span><Icon name="arrow"/></button></>:<>
       <div className="empty-collection"><div className="keepsake-scene" aria-hidden="true"><img className="scene-back back-one" src="/rewards/laurel-back.svg" alt=""/><img className="scene-back back-two" src="/rewards/compass-back.svg" alt=""/><span className="scene-spark">✧</span></div><h3>Your first keepsake awaits</h3><p>Play games. Collect free accessories.</p><button className="primary" onClick={demo}>Find a game <Icon name="arrow"/></button></div>
       <button className="explore-row" onClick={()=>open('stars')}><img src={jewel('amber')} alt=""/><span>Explore signature stars<small>Optional decoration · £2 per star</small></span><Icon name="arrow"/></button>
       </>}
       <div className="bottom-links"><button onClick={demo}>Achievement Cabinet <Icon name="arrow"/></button><button onClick={demo}>Playing Journal <Icon name="arrow"/></button></div>
      </>:tab==='showcase'?<>
       <div className="section-title"><h2>Your showcase</h2><span className="status-pill"><Icon name="account"/>Private</span></div><div className="showcase-preview"><div className="tiny-avatar">{publicName.slice(0,1).toUpperCase()||'Z'}</div><h3>{publicName||'Your public name'}</h3>{shareStars&&populated?<img className="visitor-star" src={jewel(worn)} alt={`${worn} signature star`}/>:<span className="showcase-placeholder">✧</span>}<small>Visitor preview · unpublished</small></div>
       <button className="primary wide" onClick={()=>open('showcase')}>Set up showcase <Icon name="edit"/></button><p className="essential-note">Only your chosen name and extras can be shared. Anyone with the link can view a published showcase.</p>
      </>:<>
       <div className="section-title"><h2>Private account</h2><span className="status-pill">Sample</span></div><div className="account-summary"><Icon name="account"/><div><strong>Signed in privately</strong><span>player@example.com</span></div><button className="text-button" onClick={demo}>Sign out</button></div>
       <div className="settings-rows"><button onClick={()=>open('restore')}><Icon name="collection"/><span>Restore purchased extras</span><Icon name="arrow"/></button><button onClick={demo}><Icon name="games"/><span>Export progress<small>Saves on this device</small></span><Icon name="arrow"/></button><button onClick={()=>open('edit')}><Icon name="edit"/><span>Local profile</span><Icon name="arrow"/></button><details><summary>Manage account</summary><p>Account removal and privacy controls would open here.</p><button onClick={demo}>Privacy notice</button><button onClick={demo}>Delete account…</button></details></div>
      </>}
     </section>
     {notice?<p className="notice" role="status">{notice}</p>:null}
    </div></div>
   </main><footer>Free to play. A little space for you.</footer>
  </div>
  <dialog ref={dialog} onCancel={event=>{event.preventDefault();close()}} aria-labelledby="dialog-title"><header><h2 id="dialog-title">{modal==='stars'?'Signature stars':modal==='edit'?'Your local name':modal==='showcase'?'Set up showcase':'Check collection'}</h2><button onClick={close} aria-label="Close dialog">✕</button></header>
   {modal==='stars'?<><div className="star-inspector"><img src={jewel(selected)} alt=""/><div><span className="eyebrow">{stage.minimum<=starCount?'Owned':'Appearance preview'}</span><h3>{stage.name}</h3><p>{stage.minimum} {stage.minimum===1?'star':'stars'} · £{stage.minimum*2} total</p><small>{Math.max(0,stage.minimum-starCount)} more · £{Math.max(0,stage.minimum-starCount)*2} from this sample</small></div></div><div className="star-grid">{starStages.map(item=><button key={item.id} aria-pressed={selected===item.id} aria-label={`${item.name}, ${item.minimum} stars, £${item.minimum*2} total`} onClick={()=>setSelected(item.id)}><img src={jewel(item.id)} alt=""/><span>{item.name}</span></button>)}</div><p className="essential-note">£2 per star · one-time purchases · cosmetic only. No gameplay advantage.</p><button className="primary wide" onClick={()=>{demo();close()}}>Done exploring</button></>:modal==='edit'?<form onSubmit={event=>{event.preventDefault();close()}}><label>Display name<input autoFocus value={name} onChange={event=>setName(event.target.value)} minLength={2} maxLength={32} required autoComplete="off"/></label><p className="essential-note">Preview only. Your real profile stays unchanged.</p><button className="primary wide">Use in preview</button></form>:modal==='showcase'?<form onSubmit={event=>{event.preventDefault();demo();close()}}><label>Public nickname<input autoFocus value={publicName} onChange={event=>{setPublicName(event.target.value);setConsent(false)}} minLength={2} maxLength={32} required autoComplete="off"/></label><small>2–32 characters. Keep contact details private.</small><fieldset><legend>Show visitors</legend><label className="check-row"><input type="checkbox" checked={shareStars} onChange={event=>{setShareStars(event.target.checked);setConsent(false)}}/>Signature star</label><label className="check-row"><input type="checkbox" checked={shareCollections} onChange={event=>{setShareCollections(event.target.checked);setConsent(false)}}/>Purchased collections</label></fieldset><p className="essential-note">Account, receipts, spending, saves and settings stay private. Selected categories update with verified ownership. Test extras and earned records are excluded. Anyone with the link can view; search indexing is disabled.</p><label className="check-row consent"><input type="checkbox" checked={consent} onChange={event=>setConsent(event.target.checked)}/>I want to publish this name and selected extras for anyone with the link.</label><button disabled={!consent||publicName.trim().length<2} className="primary wide">Preview publishing · no public changes</button></form>:modal==='restore'?<><p>Reconnect and check your account for purchased extras.</p><p className="essential-note">This design preview doesn’t contact your account.</p><button className="primary wide" onClick={()=>{demo();close()}}>Close</button></>:null}
  </dialog>
 </div>
}
createRoot(document.getElementById('root')!).render(<App/> )

