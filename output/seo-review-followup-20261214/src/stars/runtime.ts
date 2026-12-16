import type { CommerceSnapshot } from '../commerce/browser'
import { validStarCount } from './model.ts'

export type StarMode = 'off' | 'simulation' | 'test' | 'live'
export const resolveStarMode = (development: boolean, requested: unknown, simulation: unknown, preview: unknown): StarMode => {
  if (development && simulation === 'loopback' && preview === 'loopback') return 'simulation'
  if (requested === 'live') return 'live'
  return development && requested === 'test' ? 'test' : 'off'
}
export const verifiedStarSnapshot = (value: unknown, mode: StarMode): value is CommerceSnapshot => {
  if (!value || typeof value !== 'object' || mode === 'off') return false
  const snapshot = value as CommerceSnapshot
  return snapshot.mode === (mode === 'live' ? 'live' : 'test') && validStarCount(snapshot.starCount)
    && Array.isArray(snapshot.payments) && Array.isArray(snapshot.entitlements)
}
