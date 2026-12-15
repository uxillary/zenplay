import type { GameId } from '../app/gameCatalogue.ts'
import type { ChallengeDefinition } from './types.ts'

// One date worldwide, unaffected by travel/DST. No deadlines or absence penalties.
export const challengeDate = (now = new Date()): string => now.toISOString().slice(0, 10)

export const challengeId = (definition: Omit<ChallengeDefinition, 'id'>): string =>
  [...(definition.journeyWeek === undefined ? ['daily'] : ['journey', definition.journeyWeek, definition.journeyStep]), definition.gameId, definition.calendarDate, definition.timezone, definition.generatorVersion, definition.seed, definition.difficulty, definition.contentId, definition.completionRule].map(value => encodeURIComponent(String(value))).join('/')

export const isChallengeDefinition = (value: unknown, gameId: GameId): value is ChallengeDefinition => {
  if (!value || typeof value !== 'object') return false
  const definition = value as ChallengeDefinition
  return definition.gameId === gameId && definition.timezone === 'UTC'
    && (definition.journeyWeek === undefined && definition.journeyStep === undefined || typeof definition.journeyWeek === 'string' && definition.journeyWeek === definition.calendarDate && Number.isInteger(definition.journeyStep) && definition.journeyStep! >= 0 && definition.journeyStep! < 4)
    && ['solitaire', 'sudoku', 'pairs', 'word-search', 'noughts-crosses', 'fifteen', 'mahjong', 'flags'].includes(definition.gameId)
    && (definition.completionRule === 'finish' || definition.completionRule === 'solve-or-win')
    && typeof definition.calendarDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(definition.calendarDate)
    && Number.isFinite(Date.parse(`${definition.calendarDate}T00:00:00Z`))
    && new Date(`${definition.calendarDate}T00:00:00Z`).toISOString().slice(0, 10) === definition.calendarDate
    && Number.isSafeInteger(definition.seed) && definition.seed >= 0 && definition.seed <= 0xffffffff
    && [definition.difficulty, definition.generatorVersion, definition.contentId].every(item => typeof item === 'string' && item.length > 0)
    && definition.id === challengeId(definition)
}

// RNG contract for future adapters; no challenge UI or change to existing deals.
export const seededRandom = (initialSeed: number): (() => number) => {
  let seed = initialSeed >>> 0
  return () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 0x100000000 }
}
