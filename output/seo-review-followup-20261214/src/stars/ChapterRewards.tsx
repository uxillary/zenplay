import { StarArtwork } from './StarBadge'
import { chapterRewards } from './chapterProgress'
import { starChapters } from './collection'
import { starPrice } from './model'

export const ChapterRewards = ({count,onPreview}: {count: number | null;onPreview: (id:string)=>void}) => <section className="zp-stars-chapter-rewards" aria-labelledby="star-chapter-rewards-title">
  <header><h3 id="star-chapter-rewards-title">Little collections. Lovely rewards.</h3><span>Displays included with your stars</span></header>
  <div>{chapterRewards(count).map((reward,index)=><button type="button" key={reward.setting.id} data-chapter-reward={reward.setting.id} data-reward-unlocked={reward.unlocked} aria-label={`Preview ${reward.setting.name} display · ${reward.checked?`${reward.reached} of 5 forms · ${reward.unlocked?'Unlocked':`${reward.remaining} more stars, ${starPrice(reward.remaining!)}`}`:`${reward.setting.minimum} stars, ${starPrice(reward.setting.minimum)} total`}`} onClick={()=>onPreview(reward.setting.id)}>
    <span className="zp-stars-reward-mount" style={{background:reward.setting.paper,borderColor:reward.setting.trim}}><StarArtwork stage={reward.forms[4]}/><span>{reward.unlocked?'✓':'◇'}</span></span>
    <span className="zp-stars-reward-chapter">{starChapters[index]}</span><strong>{reward.setting.name}</strong>
    <span className="zp-stars-reward-gems" role="img" aria-label={reward.checked?`${reward.reached} of 5 forms unlocked`:'Ownership not checked'}>{reward.forms.map(form=><span key={form.id} data-collected={reward.checked&&count!>=form.minimum} aria-hidden="true"><StarArtwork stage={form}/></span>)}</span>
    <small>{reward.unlocked?'Display unlocked':reward.checked?`${reward.remaining} more · ${starPrice(reward.remaining!)}`:`${reward.setting.minimum} stars · ${starPrice(reward.setting.minimum)} total`}</small>
  </button>)}</div>
</section>
