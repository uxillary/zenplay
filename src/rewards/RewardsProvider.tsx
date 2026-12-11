import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { clearRewardEquipment, equipReward, readCollectionProgress, subscribeProgression } from '../progression/service'
import { waitForAllGameWrites } from '../persistence/pendingWrites'
import { RewardsContext, type RewardsContextValue } from './context'
import type { RewardSlot } from './catalogue'

export const RewardsProvider = ({ children }: { children: ReactNode }) => {
  const [data, setData] = useState<Pick<RewardsContextValue, 'record' | 'status'>>({ record: null, status: 'loading' })
  const [busy, setBusy] = useState(false), [message, setMessage] = useState('')
  const active = useRef(false), request = useRef(0), writing = useRef(false)
  const refresh = useCallback(async () => {
    const revision = ++request.current
    await waitForAllGameWrites()
    const result = await readCollectionProgress()
    if (active.current && request.current === revision) setData(result)
  }, [])
  useEffect(() => {
    active.current = true; queueMicrotask(() => { if (active.current) void refresh() })
    const visible = () => { if (!document.hidden) void refresh() }
    const unsubscribe = subscribeProgression(notification => { if (notification.type === 'reset') setMessage('Progression reset. Earned accessories and equipment have been removed.'); void refresh() })
    window.addEventListener('focus', visible); document.addEventListener('visibilitychange', visible)
    window.addEventListener('zenplay-continuity-applied', visible)
    return () => { active.current = false; unsubscribe(); window.removeEventListener('zenplay-continuity-applied', visible); window.removeEventListener('focus', visible); document.removeEventListener('visibilitychange', visible) }
  }, [refresh])
  const change = async (action: () => Promise<boolean>, text: string) => {
    if (writing.current) return false
    writing.current = true; setBusy(true)
    const saved = await action()
    if (saved) await refresh()
    if (active.current) { setMessage(saved ? text : 'This appearance could not be saved. Your previous choice is kept.'); setBusy(false) }
    writing.current = false
    return saved
  }
  const equip = (slot: RewardSlot, id: string | null) => change(() => equipReward(slot, id), id ? '✓ Equipped.' : 'Free appearance in use.')
  const clear = (slots?: readonly RewardSlot[]) => change(() => clearRewardEquipment(slots), 'Defaults restored. Accessories kept.')
  return <RewardsContext.Provider value={{ ...data, busy, message, equip, clear }}>{children}</RewardsContext.Provider>
}
