import { rewards, rewardProgress, slotName, equippedReward, type RewardSlot } from '../rewards/catalogue'
import { useRewards } from '../rewards/context'
import { RewardPreview } from './RewardPreview'

export const RewardChoices = ({ slots }: { slots: readonly RewardSlot[] }) => {
  const data = useRewards()
  return <section className="zp-reward-choices" aria-label="Collectible appearances">
    <p className="zp-eyebrow">From your collection</p>
    {slots.map(slot => <fieldset key={slot}><legend>{slotName[slot]}</legend><div className="zp-reward-choice-list">{rewards.filter(reward => reward.slot === slot).map(reward => {
      const owned = Boolean(data.record?.entitlements[reward.id]), equipped = equippedReward(data.record, slot)?.id === reward.id
      const progress = rewardProgress(data.record, reward)
      return <button key={reward.id} type="button" data-reward-choice={reward.id} className="zp-reward-choice" aria-pressed={equipped} disabled={data.busy || data.status !== 'available' || !owned} onClick={() => void data.equip(slot, reward.id)}><RewardPreview reward={reward} compact /><span><strong>{reward.name}</strong><small>{data.status !== 'available' ? 'Local ownership unavailable' : equipped ? 'Equipped' : owned ? 'Owned · equip' : `${progress.description} ${progress.value} of ${progress.target} recorded.`}</small></span></button>
    })}</div><button type="button" className="zp-reward-free" disabled={data.busy || data.status !== 'available' || !equippedReward(data.record, slot)} onClick={() => void data.equip(slot, null)}>{slot === 'puzzle-paper' ? 'Use default paper' : slot === 'solitaire-back' ? 'Use free card back' : 'Use free surface'}</button></fieldset>)}
    <p className="zp-reward-note">Cosmetics change only the appearance. Free choices remain available. High contrast uses the accessible presentation while keeping your selection.</p>
    {data.message ? <p role="status" className="zp-reward-note">{data.message}</p> : null}
    <a href="/collections/" className="zp-reward-free">See all your collections →</a>
  </section>
}
