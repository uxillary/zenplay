import { rewards, rewardProgress, slotName, equippedReward, type RewardSlot } from '../rewards/catalogue'
import { useRewards } from '../rewards/context'
import { RewardPreview } from './RewardPreview'
import { accessoryRequirement } from '../progression/presentation'
import { ProgressMarks } from './ProgressMarks'

export const RewardChoices = ({ slots, expanded = false }: { slots: readonly RewardSlot[]; expanded?: boolean }) => {
  const data = useRewards()
  const owned = rewards.filter(reward => slots.includes(reward.slot) && data.record?.entitlements[reward.id]).length
  const inUse = slots.flatMap(slot => equippedReward(data.record, slot) ?? [])
  const Container = expanded ? 'section' : 'details'
  const Heading = expanded ? 'h2' : 'summary'
  return <Container className="zp-reward-choices">
    <Heading>Accessories <span>{data.status === 'available' ? inUse.length ? `✓ ${inUse.map(reward => reward.name).join(' · ')}` : `${owned} owned` : 'Your collection'}</span></Heading>
    {slots.map(slot => <fieldset key={slot}><legend>{slotName[slot]}</legend><div className="zp-reward-choice-list">{rewards.filter(reward => reward.slot === slot).map(reward => {
      const owned = Boolean(data.record?.entitlements[reward.id]), equipped = equippedReward(data.record, slot)?.id === reward.id
      const progress = rewardProgress(data.record, reward)
      return <button key={reward.id} type="button" data-reward-choice={reward.id} className="zp-reward-choice" aria-label={`${reward.name}. ${data.status !== 'available' ? 'Ownership unavailable' : equipped ? 'Equipped' : owned ? 'Owned. Equip' : `${progress.description} ${progress.value} of ${progress.target} recorded`}`} aria-pressed={equipped} disabled={data.busy || data.status !== 'available' || !owned} onClick={() => void data.equip(slot, reward.id)}><RewardPreview reward={reward} compact /><span><strong>{reward.name}</strong><small>{data.status !== 'available' ? 'Ownership unavailable' : equipped ? '✓ Equipped' : owned ? 'Owned · equip' : accessoryRequirement(reward.id)}</small>{!owned && data.status === 'available' ? <ProgressMarks value={progress.value} target={progress.target} label={`${reward.name} progress`} /> : null}</span></button>
    })}</div><button type="button" className="zp-reward-free" disabled={data.busy || data.status !== 'available' || !equippedReward(data.record, slot)} onClick={() => void data.equip(slot, null)}>{slot === 'puzzle-paper' ? 'Use default paper' : slot === 'solitaire-back' ? 'Use free card back' : 'Use free surface'}</button></fieldset>)}
    <details className="zp-record-help"><summary>About appearances</summary><p>Free choices stay available. Accessories change only the appearance. High contrast keeps the accessible presentation.</p></details>
    {data.message ? <p role="status" className="zp-reward-note">{data.message}</p> : null}
    <a href="/collections/" className="zp-reward-free">Collections →</a>
  </Container>
}
