import type { MouseEvent } from 'react'
import { appPathForNavigation, shouldHandleLinkClick, type AppNavigation } from '../app/navigation'

export const journeyNavigation = (week?: string, step?: number): AppNavigation => ({ screen: 'journeys', gameId: null, ...(week ? { journeyWeek: week } : {}), ...(step === undefined ? {} : { journeyStep: String(step) }) })
export const journeyHref = (week?: string, step?: number) => appPathForNavigation(journeyNavigation(week, step))
export const journeyLink = (onNavigate: (navigation: AppNavigation) => void, week?: string, step?: number) => (event: MouseEvent<HTMLAnchorElement>) => {
  if (shouldHandleLinkClick(event)) { event.preventDefault(); onNavigate(journeyNavigation(week, step)) }
}
