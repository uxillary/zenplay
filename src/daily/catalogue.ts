import { challengeId } from '../progression/challenges.ts'
import type { ChallengeDefinition } from '../progression/types.ts'
import { validDate } from './dates.ts'
import { supportedJourneyChallenge } from '../journeys/catalogue.ts'
export { validDate, shiftDate, formatDailyDate } from './dates.ts'

export const ARCHIVE_START = '2026-12-10'
export const DAILY_VERSION = '1'
export const dailyGames = ['sudoku', 'word-search', 'pairs', 'fifteen'] as const
export type DailyGameId = typeof dailyGames[number]

export const availableDate = (date: string, today: string): boolean => validDate(date) && date >= ARCHIVE_START && date <= today

// Frozen V1 schedule/content IDs. New generator/content changes need a new version;
// keep this mapping available so existing archive links and saves remain reproducible.
export const dailyDefinitions = (date: string, version = DAILY_VERSION): ChallengeDefinition[] => {
  if (version !== '1' || !validDate(date) || date < ARCHIVE_START) return []
  const day = Math.floor((Date.parse(`${date}T00:00:00Z`) - Date.parse(`${ARCHIVE_START}T00:00:00Z`)) / 86400000)
  return [0, 1, 2].map(slot => {
    const gameId = dailyGames[(day + slot) % 4]
    // Integer arithmetic only: stable across devices, timezones and JS engines.
    const seed = (Math.imul(day + 1, 2654435761) + Math.imul(slot + 1, 1013904223)) >>> 0
    const variation = Math.floor(day / 4) + slot
    const difficulty = gameId === 'sudoku' ? ['easy', 'medium', 'hard'][variation % 3]
      : gameId === 'pairs' ? ['easy', 'standard', 'more'][variation % 3]
        : gameId === 'fifteen' ? (variation % 2 ? 'steady' : 'gentle') : 'six-words'
    const contentId = gameId === 'sudoku' ? `${difficulty}-${1 + Math.floor(day / 3) % 2}`
      : gameId === 'word-search' ? `${['animals', 'garden', 'food', 'seaside', 'home', 'nature'][variation % 6]}-${1 + Math.floor(day / 6) % 2}`
        : gameId === 'pairs' ? `symbols-${difficulty}` : `legal-shuffle-${difficulty === 'gentle' ? 20 : 40}`
    const definition: Omit<ChallengeDefinition, 'id'> = { calendarDate: date, timezone: 'UTC', gameId, seed, difficulty, contentId, generatorVersion: `daily-${gameId}-v1`, completionRule: 'solve-or-win' }
    return { ...definition, id: challengeId(definition) }
  })
}

export const supportedDailyChallenge = (definition: ChallengeDefinition): boolean => definition.journeyWeek === undefined && definition.journeyStep === undefined && typeof definition.calendarDate === 'string' && dailyDefinitions(definition.calendarDate).some(item =>
  (Object.keys(item) as (keyof ChallengeDefinition)[]).every(key => item[key] === definition[key]))
export const supportedChallenge = (definition: ChallengeDefinition): boolean => supportedDailyChallenge(definition) || supportedJourneyChallenge(definition)
export const dailyDifficulty = (definition: ChallengeDefinition): string => definition.gameId === 'pairs'
  ? `${({ easy: 6, standard: 8, more: 12 } as Record<string, number>)[definition.difficulty]} pairs`
  : definition.gameId === 'fifteen' ? `${definition.difficulty === 'gentle' ? 'Gentle · 20' : 'Steady · 40'} shuffle steps`
    : definition.gameId === 'word-search' ? 'Six words' : definition.difficulty[0].toUpperCase() + definition.difficulty.slice(1)
