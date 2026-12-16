import { useEffect, useState } from 'react'
import { challengeDatabase } from '../persistence/database'
import { waitForGameWrites } from '../persistence/pendingWrites'
import { readProgression, subscribeProgression } from '../progression/service'
import type { DailyData } from '../daily/useDailyData'
import { journeyRouteDefinitions, journeyTrails, supportedJourneyChallenge } from './catalogue'

export const useJourneyData = (week: string): DailyData => {
  const [data, setData] = useState<DailyData>({ loading: true, unavailable: false, record: null, saved: [] })
  useEffect(() => {
    let active = true, serial = 0
    const refresh = async () => {
      const request = ++serial
      const definitions = journeyTrails.flatMap(trail => journeyRouteDefinitions(week, trail))
      await Promise.all(definitions.map(definition => waitForGameWrites(`challenge:${definition.id}`)))
      const progression = await readProgression()
      let unavailable = progression.status === 'unavailable'
      const saved = (await Promise.all(definitions.map(async definition => {
        try {
          const raw = await challengeDatabase.get(definition.id) as { definition?: typeof definition } | undefined
          if (raw && (!raw.definition || raw.definition.id !== definition.id || !supportedJourneyChallenge(raw.definition))) unavailable = true
          return raw ? definition.id : null
        } catch { unavailable = true; return null }
      }))).filter((id): id is string => id !== null)
      if (active && request === serial) setData({ loading: false, unavailable, record: progression.record, saved })
    }
    void refresh()
    const unsubscribe = subscribeProgression(() => { void refresh() })
    window.addEventListener('focus', refresh)
    return () => { active = false; unsubscribe(); window.removeEventListener('focus', refresh) }
  }, [week])
  return data
}
