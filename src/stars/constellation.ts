import {starStages,validStarCount} from './model.ts'

// These are named forms, not a representation of the amount spent or star total.
export const formConstellation=(count:number,worn:string|null)=>{
  if(!validStarCount(count))return null
  const marks=starStages.map((stage,index)=>{
    const angle=(index/starStages.length*360-90)*Math.PI/180,collected=count>=stage.minimum
    return {stage,collected,selected:collected&&stage.id===worn,checkpoint:(index+1)%5===0,x:Math.cos(angle),y:Math.sin(angle)}
  })
  const collected=marks.filter(mark=>mark.collected).length
  return {marks,collected,complete:collected===starStages.length}
}
