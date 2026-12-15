import { challengeId } from '../progression/challenges.ts'
import type { ChallengeDefinition, ProgressionRecord } from '../progression/types.ts'
import { formatDailyDate, shiftDate, validDate } from '../daily/dates.ts'

export const JOURNEY_START = '2026-12-14'
export const JOURNEY_VERSION = '1'
export const journeyScenes = [
  { id: 'garden', name: 'Through the garden', description: 'A winding path, a quiet corner, a little room to grow.', keepsake: 'The garden gate', words: 'garden', stops: ['Wander the beds', 'Notice the details', 'A quiet corner', 'Find your way'] },
  { id: 'shore', name: 'Along the shore', description: 'Follow the tide, notice the small things and take the long way home.', keepsake: 'A shell from the shore', words: 'seaside', stops: ['By the water', 'Little discoveries', 'A sheltered spot', 'The way home'] },
  { id: 'woodland', name: 'Under the leaves', description: 'Dappled light and small discoveries along a woodland trail.', keepsake: 'The woodland leaf', words: 'nature', stops: ['Among the trees', 'Look a little closer', 'A clearing', 'The winding trail'] },
] as const
export const weekOf = (date: string): string => {
  if (!validDate(date)) return ''
  const weekday = new Date(`${date}T12:00:00Z`).getUTCDay()
  return shiftDate(date, -((weekday + 6) % 7))
}
export const validWeek = (week: string): boolean => validDate(week) && week >= JOURNEY_START && weekOf(week) === week
export const availableWeek = (week: string, today: string): boolean => validWeek(week) && validDate(today) && week <= weekOf(today)
const edition = (week: string): number => Math.round((Date.parse(`${week}T00:00:00Z`) - Date.parse(`${JOURNEY_START}T00:00:00Z`)) / (7 * 86400000))
export const sceneForWeek = (week: string) => {
  if (!validWeek(week)) throw new Error('Unknown journey edition')
  return journeyScenes[edition(week) % journeyScenes.length]
}
export const weekLabel = (week: string) => `Week of ${formatDailyDate(week, true)} ${week.slice(0,4)}`

// Frozen V1 editions: all four stops are open at once and remain available.
// Bundled Sudoku/Word Search content rotates; no claim of unique new grids.
export const journeyDefinitions = (week: string, version = JOURNEY_VERSION): ChallengeDefinition[] => {
  if (!validWeek(week) || version !== '1') return []
  const number = edition(week), scene = sceneForWeek(week)
  return (['word-search', 'pairs', 'sudoku', 'fifteen'] as const).map((gameId, journeyStep) => {
    const difficulty = gameId === 'pairs' || gameId === 'sudoku' ? 'easy' : gameId === 'fifteen' ? 'gentle' : 'six-words'
    const contentId = gameId === 'word-search' ? `${scene.words}-${1 + Math.floor(number / 3) % 2}` : gameId === 'sudoku' ? `easy-${1 + number % 2}` : gameId === 'pairs' ? 'symbols-easy' : 'legal-shuffle-20'
    const definition: Omit<ChallengeDefinition, 'id'> = { journeyWeek: week, journeyStep, calendarDate: week, timezone: 'UTC', gameId, seed: (Math.imul(number + 1, 2246822519) + Math.imul(journeyStep + 1, 3266489917)) >>> 0, difficulty, contentId, generatorVersion: `journey-${gameId}-v1`, completionRule: 'solve-or-win' }
    return { ...definition, id: challengeId(definition) }
  })
}
export const supportedJourneyChallenge = (definition: ChallengeDefinition): boolean => typeof definition.journeyWeek === 'string' && journeyDefinitions(definition.journeyWeek).some(item =>
  (Object.keys(item) as (keyof ChallengeDefinition)[]).every(key => definition[key] === item[key]))
export const journeyProgress = (record: ProgressionRecord | null, week: string) => {
  const definitions = journeyDefinitions(week)
  const completed = definitions.filter(definition => {
    const receipt = record?.challenges[definition.id]
    return receipt && receipt.definition.id === definition.id && supportedJourneyChallenge(receipt.definition) && receipt.attemptsCompleted > 0
  }).map(definition => definition.id)
  return { definitions, completed, finished: definitions.length === 4 && completed.length === 4 }
}
export const collectedJourneyWeeks = (record: ProgressionRecord | null): string[] => [...new Set(Object.values(record?.challenges ?? {}).flatMap(receipt => supportedJourneyChallenge(receipt.definition) ? [receipt.definition.journeyWeek!] : []))].filter(week => journeyProgress(record, week).finished).sort().reverse()
