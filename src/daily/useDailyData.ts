import { useEffect, useState } from 'react'
import { challengeDate } from '../progression/challenges'
import { readProgression, subscribeProgression } from '../progression/service'
import type { ProgressionRecord } from '../progression/types'
import { challengeDatabase } from '../persistence/database'
import { waitForGameWrites } from '../persistence/pendingWrites'
import { availableDate, dailyDefinitions, shiftDate, supportedChallenge } from './catalogue'

export const useToday = (): string => {
  const [today, setToday] = useState(() => challengeDate())
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>
    const update = () => {
      clearTimeout(timer)
      setToday(challengeDate())
      const now = new Date()
      const next = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1)
      timer = setTimeout(update, Math.max(100, next - now.getTime() + 50))
    }
    const visible = () => { if (!document.hidden) update() }
    update()
    document.addEventListener('visibilitychange', visible)
    window.addEventListener('focus', update)
    return () => { clearTimeout(timer); document.removeEventListener('visibilitychange', visible); window.removeEventListener('focus', update) }
  }, [])
  return today
}

export type DailyData = { loading: boolean; unavailable: boolean; record: ProgressionRecord | null; saved: string[] }
export const useDailyData = (date: string): DailyData => {
  const [data, setData] = useState<DailyData>({ loading: true, unavailable: false, record: null, saved: [] })
  useEffect(() => {
    let active = true
    let revision = 0
    const refresh = async () => {
      const request = ++revision
      const definitions = Array.from({ length: 7 }, (_, index) => shiftDate(date, index - 3)).filter(day => availableDate(day, challengeDate())).flatMap(day => dailyDefinitions(day))
      await Promise.all(definitions.map(definition => waitForGameWrites(`challenge:${definition.id}`)))
      const progression = await readProgression()
      let unavailable = progression.status === 'unavailable'
      const saved = (await Promise.all(definitions.map(async definition => {
        try {
          const raw = await challengeDatabase.get(definition.id) as { definition?: typeof definition } | undefined
          if (raw && (!raw.definition || !supportedChallenge(raw.definition))) unavailable = true
          return raw ? definition.id : null
        } catch { unavailable = true; return null }
      }))).filter((id): id is string => id !== null)
      if (active && request === revision) setData({ loading: false, unavailable, record: progression.record, saved })
    }
    void refresh()
    const unsubscribe = subscribeProgression(() => { void refresh() })
    window.addEventListener('focus', refresh)
    return () => { active = false; unsubscribe(); window.removeEventListener('focus', refresh) }
  }, [date])
  return data
}
