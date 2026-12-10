import { useEffect, useState } from 'react'
import { gameCatalogue } from '../app/gameCatalogue'
import { readStatistics } from '../persistence/statistics'
import { waitForAllGameWrites } from '../persistence/pendingWrites'
import type { GameStatistics } from '../persistence/types'
import { readCollectionProgress, subscribeProgression } from './service'
import type { ProgressionRecord } from './types'

export const usePersonalProgress = () => {
  const [data, setData] = useState<{ status: 'loading' | 'available' | 'unavailable'; record: ProgressionRecord | null; statistics: GameStatistics[] }>({ status: 'loading', record: null, statistics: [] })
  useEffect(() => {
    let active = true, request = 0
    const refresh = async () => {
      const revision = ++request
      await waitForAllGameWrites()
      const [progression, statistics] = await Promise.all([
        readCollectionProgress(),
        Promise.all(gameCatalogue.filter(game => game.id !== 'flags').map(game => readStatistics(game.id))),
      ])
      if (active && revision === request) setData({ status: progression.status, record: progression.record, statistics })
    }
    const visible = () => { if (!document.hidden) void refresh() }
    void refresh()
    const unsubscribe = subscribeProgression(() => { void refresh() })
    window.addEventListener('focus', refresh)
    document.addEventListener('visibilitychange', visible)
    return () => { active = false; unsubscribe(); window.removeEventListener('focus', refresh); document.removeEventListener('visibilitychange', visible) }
  }, [])
  return data
}
