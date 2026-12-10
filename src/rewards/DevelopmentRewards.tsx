// Vite's DEV-only import removes this module and its fixtures from production.
// All state is in memory. No provider, database, storage or event service is used.
import { useState } from 'react'
import { RewardCollections } from '../components/RewardCollections'
import { RewardsContext } from './context'
import { emptyProgression } from '../progression/model'
import { rewards, rewardSlots } from './catalogue'
import type { ProgressionRecord } from '../progression/types'

export const DevelopmentRewards = () => {
  const [record, setRecord] = useState<ProgressionRecord | null>(null)
  const [message, setMessage] = useState('Development inspection · memory only')
  const fixture = (state: 'locked' | 'owned' | 'equipped') => {
    const next = emptyProgression('development-only-memory', '2026-12-10T12:00:00Z')
    if (state !== 'locked') for (const reward of rewards) next.entitlements[reward.id] = { unlockedAt: '2026-12-10T12:00:00Z', source: 'legacy', sourceAchievement: 'development-only' }
    if (state === 'equipped') for (const slot of rewardSlots) next.equipment[slot] = { rewardId: rewards.find(reward => reward.slot === slot)!.id, equippedAt: '2026-12-10T12:00:00Z' }
    setRecord(next); setMessage(`Development inspection · ${state} fixture · memory only`)
  }
  return <RewardsContext.Provider value={{ record, status: 'available', busy: false, message, equip: async (slot, id) => { if (id && !record?.entitlements[id]) return false; setRecord(current => { const next = structuredClone(current ?? emptyProgression('development-only-memory', '2026-12-10T12:00:00Z')); if (id) next.equipment[slot] = { rewardId: id, equippedAt: '2026-12-10T12:00:00Z' }; else delete next.equipment[slot]; return next }); return true }, clear: async slots => { setRecord(current => { if (!current) return current; const next = structuredClone(current); for (const slot of slots ?? rewardSlots) delete next.equipment[slot]; return next }); return true } }}>
    <aside className="zp-dev-rewards"><strong>Development inspection · memory only</strong><p>These examples never write player progression, settings or saves.</p>{(['locked','owned','equipped'] as const).map(state => <button type="button" key={state} onClick={() => fixture(state)}>{state}</button>)}</aside>
    <div onClickCapture={event => { if ((event.target as Element).closest('a')) event.preventDefault() }}><RewardCollections onNavigate={() => { setMessage('Development inspection · navigation is disabled; no player data is used.') }} onDefaults={() => { setMessage('Development inspection · defaults restored in memory only.') }} /></div>
  </RewardsContext.Provider>
}
