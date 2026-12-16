import { useRef } from 'react'

export type StarWorkspaceView = 'jewels' | 'style' | 'looks'
const views = [{id:'jewels',label:'Jewels',icon:'✦'}, {id:'style',label:'Style',icon:'◈'}, {id:'looks',label:'Saved looks',icon:'▧'}] as const
export const StarWorkspaceNav = ({view,onChange}: {view: StarWorkspaceView;onChange: (view: StarWorkspaceView) => void}) => {
  const nav = useRef<HTMLDivElement>(null)
  return <div className="zp-stars-workspace-nav" role="tablist" aria-label="Your star studio" ref={nav}>{views.map((item,index)=><button type="button" role="tab" key={item.id} id={'star-view-'+item.id} data-stars-view={item.id} aria-controls={'star-panel-'+item.id} aria-selected={view===item.id} tabIndex={view===item.id?0:-1} onClick={()=>onChange(item.id)} onKeyDown={event=>{
    const next=event.key==='ArrowRight'?(index+1)%views.length:event.key==='ArrowLeft'?(index+views.length-1)%views.length:event.key==='Home'?0:event.key==='End'?views.length-1:null
    if(next===null)return
    event.preventDefault();onChange(views[next].id);nav.current?.querySelector<HTMLButtonElement>(`[data-stars-view="${views[next].id}"]`)?.focus()
  }}><span aria-hidden="true">{item.icon}</span>{item.label}</button>)}</div>
}
