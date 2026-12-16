import type { MouseEvent } from 'react'
import { appPathForNavigation, shouldHandleLinkClick, type AppNavigation } from '../app/navigation'
import type { JourneyTrail } from './catalogue'

export const journeyNavigation = (week?: string, step?: number, trail: JourneyTrail = 'classic'): AppNavigation => ({ screen: 'journeys', gameId: null, ...(week ? { journeyWeek: week } : {}), ...(step === undefined ? {} : { journeyStep: String(step) }), ...(trail === 'classic' ? {} : { journeyTrail: trail }) })
export const journeyHref = (week?: string, step?: number, trail: JourneyTrail = 'classic') => appPathForNavigation(journeyNavigation(week, step, trail))
export const journeyLink = (onNavigate: (navigation: AppNavigation) => void, week?: string, step?: number, trail: JourneyTrail = 'classic') => (event: MouseEvent<HTMLAnchorElement>) => {
  if (shouldHandleLinkClick(event)) { event.preventDefault(); onNavigate(journeyNavigation(week, step, trail)) }
}
