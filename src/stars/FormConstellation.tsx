import {Fragment} from 'react'
import {formConstellation} from './constellation'
import {starAccent} from './collection'

export const FormConstellation=({count,worn}:{count:number;worn:string|null})=>{
  const constellation=formConstellation(count,worn)
  if(!constellation)return null
  const point=(value:number)=>160+value*144
  return <svg className="zp-form-constellation" viewBox="0 0 320 320" data-form-constellation={constellation.collected} data-complete={constellation.complete} aria-hidden="true"><title>{constellation.collected} of 20 forms collected</title>{constellation.marks.map((mark,index)=>{
    const previous=constellation.marks[(index+19)%20],x=point(mark.x),y=point(mark.y),colour=mark.collected?starAccent(mark.stage):'currentColor'
    return <Fragment key={mark.stage.id}><line x1={point(previous.x)} y1={point(previous.y)} x2={x} y2={y} stroke="currentColor" opacity={mark.collected&&previous.collected ? .85 : .16} strokeWidth={1.5}/><g data-constellation-form={mark.stage.id} data-collected={mark.collected}>{mark.selected?<circle cx={x} cy={y} r={10} fill="none" stroke={colour} strokeWidth={2}/>:null}{mark.checkpoint?<path d={`M${x} ${y-6}L${x+6} ${y}L${x} ${y+6}L${x-6} ${y}Z`} fill={mark.collected?colour:'none'} stroke={colour} strokeWidth={2}/>:<circle cx={x} cy={y} r={4.5} fill={mark.collected?colour:'none'} stroke={colour} strokeWidth={1.5}/>}</g></Fragment>
  })}</svg>
}
