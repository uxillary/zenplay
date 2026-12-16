import { createContext, useContext } from 'react'
import type { ProgressionRecord } from '../progression/types'
import type { RewardSlot } from './catalogue'

export type RewardsContextValue = {
  record: ProgressionRecord | null; status: 'loading' | 'available' | 'unavailable'; busy: boolean; message: string
  equip: (slot: RewardSlot, id: string | null) => Promise<boolean>
  clear: (slots?: readonly RewardSlot[]) => Promise<boolean>
}
export const RewardsContext = createContext<RewardsContextValue>({ record: null, status: 'loading', busy: false, message: '', equip: async () => false, clear: async () => false })
export const useRewards = () => useContext(RewardsContext)
