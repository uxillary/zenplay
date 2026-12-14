import type { StarStage } from './model'
import type { StarSetting } from './presentation'
import { StarPortrait } from './StarPortrait'

type Props={stage:StarStage|null;setting:StarSetting;checked:boolean;name?:string;message:string;canUndo:boolean;hasUndo:boolean;onUndo:()=>void;onDismiss:()=>void;inGallery:boolean}
export const AppearanceFeedback=({stage,setting,checked,name,message,canUndo,hasUndo,onUndo,onDismiss,inGallery}:Props)=><div className="zp-stars-appearance-undo zp-stars-look-feedback" data-appearance-feedback data-feedback-location={inGallery?'gallery':'studio'}>
  {stage?<StarPortrait key={stage.id} stage={stage} small/>:<span className="zp-stars-feedback-initial" aria-hidden="true">{name?.slice(0,1).toUpperCase()??'Y'}</span>}
  <div><p role="status" tabIndex={-1}>{checked?(stage?.name??'Quiet profile')+' · '+message:'Reconnect to check your look.'}</p><small>{checked?setting.name:'Verification needed'}</small></div>
  {hasUndo?<button type="button" className="zp-stars-text-button" data-undo-star-appearance disabled={!canUndo} onClick={onUndo}>Undo</button>:null}
  <button type="button" className="zp-stars-text-button" aria-label="Dismiss appearance update" onClick={onDismiss}>×</button>
</div>
