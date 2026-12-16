import { nextStarStage, starStage, validStarCount } from './model.ts'

// Progress belongs to the current collection stage, not a remembered worn form.
export const stageJourney=(count:number)=>{
  if(!validStarCount(count))return null
  const current=starStage(count),next=nextStarStage(count)
  const start=current?.minimum??0
  return {current,next,start,gained:next?count-start:0,total:next?next.minimum-start:0,remaining:next?next.minimum-count:0,complete:!next&&!!current}
}
