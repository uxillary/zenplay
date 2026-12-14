import { starStages, validStarCount } from './model.ts'
import { starSettings } from './presentation.ts'

export const chapterRewards = (count: number | null) => starSettings.slice(1).map((setting,index) => {
  const checked=count!==null&&validStarCount(count)
  const forms=starStages.slice(index*5,index*5+5)
  return {setting,forms,checked,reached:checked?forms.filter(form=>form.minimum<=count).length:0,unlocked:checked&&count>=setting.minimum,remaining:checked?Math.max(0,setting.minimum-count):null}
})
