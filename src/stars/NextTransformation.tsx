import {StarPortrait} from './StarPortrait'
import {StarArtwork} from './StarBadge'
import {stageJourney} from './stageJourney'
import {starPrice,type StarStage} from './model'

type Props={count:number;goal:StarStage|null;pinned:boolean;onPreview:(id:string)=>void;onUnpin:()=>void}
export const NextTransformation=({count,goal,pinned,onPreview,onUnpin}:Props)=>{
  const journey=stageJourney(count)
  if(!journey)return null
  if(journey.complete&&journey.current)return <section className="zp-stars-journey-complete" data-final-star={journey.current.id}><StarPortrait stage={journey.current}/><div><p className="zp-stars-eyebrow">All 20 forms collected</p><h3>Your constellation, complete.</h3><button type="button" className="zp-stars-text-button" onClick={()=>onPreview(journey.current!.id)}>Preview {journey.current.name}</button></div></section>
  if(!journey.next)return null
  const {current,next,gained,total,remaining}=journey
  const distant=pinned&&goal&&goal.id!==next.id
  return <section className="zp-stars-next zp-stars-transformation" data-next-star={next.id} data-star-goal={!distant?next.id:undefined} aria-label="Your next transformation">
    <header><p className="zp-stars-eyebrow">Your next transformation</p><span>{remaining===1?'One star to transform':`${remaining} stars to transform`}</span></header>
    <div className="zp-stars-transform-pair"><div>{current?<StarPortrait stage={current} small/>:<span className="zp-stars-free-seed" aria-hidden="true">✧</span>}<span>{current?.name??'Your beginning'}</span></div><div className="zp-stars-transform-path"><span aria-hidden="true">→</span><progress data-stage-progress value={gained} max={total} aria-label={`Progress from ${current?.name??'the beginning'} to ${next.name}`}/><small>{gained} / {total} stars</small></div><div><StarPortrait stage={next}/><strong>{next.name}</strong><span>Next form · preview</span></div></div>
    <div className="zp-stars-transform-actions"><p>{remaining} more {remaining===1?'star':'stars'} · <strong>{starPrice(remaining)}</strong></p><button type="button" className="zp-stars-text-button" onClick={()=>onPreview(next.id)}>Preview {next.name}</button>{pinned&&!distant?<button type="button" className="zp-stars-text-button" onClick={onUnpin}>Unpin</button>:null}</div>
    {distant?<div className="zp-stars-pinned-destination" data-star-goal={goal.id}><StarArtwork stage={goal}/><div><span>Your pinned goal</span><strong>{goal.name}</strong><small>{goal.minimum-count} more stars · {starPrice(goal.minimum-count)}</small></div><button type="button" className="zp-stars-text-button" onClick={()=>onPreview(goal.id)}>Preview</button><button type="button" className="zp-stars-text-button" onClick={onUnpin}>Unpin</button></div>:null}
  </section>
}
