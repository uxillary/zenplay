import {useLayoutEffect,useRef,type ReactNode,type CSSProperties} from 'react'
import {StarPortrait} from './StarPortrait'
import {StarArtwork} from './StarBadge'
import {starStage,starStages,type StarStage} from './model'
import {starStories,lightMarks} from './presentation'
import {starPurchasePreview} from './purchasePreview'
import {starAccent,type PurchaseReveal} from './collection'

const firstLightGreetings:Partial<Record<StarStage['id'],string>>={amber:'Your first light','rose-quartz':'A rosy new chapter',peridot:'A fresh little spark',aquamarine:'A little ocean light',emerald:'First light, complete'}

export const StageReveal=({reveal,count,children}:{reveal:PurchaseReveal;count:number;children:ReactNode})=>{
  const heading=useRef<HTMLHeadingElement>(null)
  useLayoutEffect(()=>{const frame=requestAnimationFrame(()=>{heading.current?.focus({preventScroll:true});heading.current?.scrollIntoView({block:'center'})});return()=>cancelAnimationFrame(frame)},[reveal.payment])
  const changes=starPurchasePreview(reveal.before,reveal.quantity)
  if(!changes||count<changes.after)return null
  const before=starStage(reveal.before),others=changes.forms.filter(form=>form.id!==reveal.stage.id),shown=others.slice(-3),marks=lightMarks(changes.after)
  const early=reveal.unlocked&&reveal.stage.minimum<=5
  return <section className="zp-stars-reveal zp-stars-milestone-reveal" aria-labelledby="star-reveal-title" data-star-reveal data-early-star-reveal={early?reveal.stage.id:undefined} data-reveal-forms={changes.forms.map(form=>form.id).join(' ')} data-reveal-total={changes.after} style={early?{'--reveal-light':starAccent(reveal.stage)} as CSSProperties:undefined}>
    <header><p className="zp-stars-eyebrow">{early?firstLightGreetings[reveal.stage.id]:reveal.unlocked?'A new little chapter':'A little more sparkle'}</p><h3 id="star-reveal-title" tabIndex={-1} ref={heading}>{reveal.unlocked?`Meet ${reveal.stage.name}.`:'Your collection grew.'}</h3><p role="status">{reveal.quantity} {reveal.quantity===1?'star added':'stars added'} · {count} now in your collection.</p></header>
    {reveal.unlocked?<><div className="zp-stars-reveal-transformation"><div>{before?<StarPortrait stage={before} small/>:<span className="zp-stars-free-seed" aria-hidden="true">✧</span>}<span>{before?.name??'Your beginning'}</span></div><span className="zp-stars-reveal-arrow" aria-hidden="true">→</span><div data-new-form={reveal.stage.id}><StarPortrait stage={reveal.stage}/><strong>{reveal.stage.name}</strong><span>New form unlocked</span></div></div><p className="zp-stars-reveal-story">{starStories[reveal.stage.id]}</p></>:<div className="zp-stars-reveal-light"><StarPortrait stage={reveal.stage} small/>{changes.marksAdded>0?<div><strong>{changes.marksAdded} new gold light {changes.marksAdded===1?'mark':'marks'}</strong><div className="zp-stars-light-marks" data-reveal-lights={marks.filled} role="img" aria-label={`${marks.filled} of ${marks.slots} collection light marks`}>{Array.from({length:marks.slots},(_,index)=><i key={index} data-lit={index<marks.filled} aria-hidden="true"/>)}</div></div>:<p>All 20 forms collected. Your star total grew.</p>}</div>}
    {early?<div className="zp-stars-first-lights" data-first-lights><ol aria-label="First light collection">{starStages.slice(0,5).map(stage=>{const collected=stage.minimum<=changes.after;return <li key={stage.id} data-first-light={stage.id} data-collected={collected} data-newly-collected={collected&&stage.minimum>reveal.before} aria-current={stage.id===reveal.stage.id?'step':undefined}><span className="zp-stars-first-light-gem" aria-hidden="true">{collected?<StarArtwork stage={stage}/>:<i/>}</span><span>{stage.name}</span><span className="zp-stars-first-light-status">{collected?'Collected':'Not collected'}</span></li>})}</ol><p>First light · {Math.min(changes.after,5)} / 5 forms</p></div>:null}
    {others.length&&!early?<div className="zp-stars-reveal-extras" aria-label="Other forms unlocked by this purchase">{shown.map(form=><span data-new-form={form.id} key={form.id}><StarArtwork stage={form}/><span>{form.name}</span></span>)}{others.length>shown.length?<small>+{others.length-shown.length} more forms</small>:null}</div>:null}
    {changes.settings.map(setting=><div className="zp-stars-reveal-setting" data-reveal-setting={setting.id} key={setting.id}><span aria-hidden="true" style={{background:setting.paper,borderColor:setting.trim}}/><p><strong>{setting.name}</strong><span>Display unlocked · included</span></p><span aria-hidden="true">✓</span></div>)}
    <div className="zp-stars-reveal-actions">{children}</div>
  </section>
}
