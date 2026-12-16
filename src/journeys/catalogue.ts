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
export const journeyTrails = ['classic', 'orchard', 'riverside', 'starlight'] as const
export type JourneyTrail = typeof journeyTrails[number]
export const isJourneyTrail = (value: string): value is JourneyTrail => journeyTrails.some(trail => trail === value)
export const additionalJourneyScenes = {
  orchard: { id: 'orchard', name: 'Through the orchard', description: 'Fruit on the branches, a quiet bench and a path between the trees.', keepsake: 'An apple from the orchard', words: 'orchard', stops: ['Among the branches', 'A small harvest', 'Rest in the shade', 'The orchard gate'] },
  riverside: { id: 'riverside', name: 'By the river', description: 'Follow the water, cross the old bridge and watch the boats drift by.', keepsake: 'The little river boat', words: 'riverside', stops: ['Along the bank', 'Beside the reeds', 'Across the bridge', 'Follow the current'] },
  starlight: { id: 'starlight', name: 'Under the stars', description: 'A lantern, a winding hill path and a sky full of small discoveries.', keepsake: 'A lantern under the stars', words: 'starlight', stops: ['As evening falls', 'Points of light', 'A quiet lookout', 'The lantern path'] },
} as const
export const weekOf = (date: string): string => {
  if (!validDate(date)) return ''
  const weekday = new Date(`${date}T12:00:00Z`).getUTCDay()
  return shiftDate(date, -((weekday + 6) % 7))
}
export const validWeek = (week: string): boolean => validDate(week) && week >= JOURNEY_START && weekOf(week) === week
export const availableWeek = (week: string, today: string): boolean => validWeek(week) && validDate(today) && week <= weekOf(today)
const edition = (week: string): number => Math.round((Date.parse(`${week}T00:00:00Z`) - Date.parse(`${JOURNEY_START}T00:00:00Z`)) / (7 * 86400000))
export const sceneForWeek = (week: string, trail: JourneyTrail = 'classic') => {
  if (!validWeek(week)) throw new Error('Unknown journey edition')
  if (trail !== 'classic') return additionalJourneyScenes[trail]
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
// Additional routes have distinct generator identities; the original V1 mapping stays frozen.
export const journeyRouteDefinitions = (week: string, trail: JourneyTrail = 'classic'): ChallengeDefinition[] => {
  if (trail === 'classic') return journeyDefinitions(week)
  if (!validWeek(week)) return []
  const number = edition(week), scene = additionalJourneyScenes[trail]
  const offset = { orchard: 0x134b, riverside: 0x7297, starlight: 0x91f3 }[trail]
  return (['word-search', 'pairs', 'sudoku', 'fifteen'] as const).map((gameId, journeyStep) => {
    const difficulty = gameId === 'pairs' ? trail === 'starlight' ? 'more' : 'standard'
      : gameId === 'sudoku' ? trail === 'orchard' ? 'easy' : 'medium'
        : gameId === 'fifteen' ? trail === 'orchard' ? 'gentle' : 'steady' : 'six-words'
    const contentId = gameId === 'word-search' ? `${scene.words}-${1 + number % 2}`
      : gameId === 'sudoku' ? `${difficulty}-${1 + (number + (trail === 'orchard' || trail === 'starlight' ? 1 : 0)) % 2}`
        : gameId === 'pairs' ? `symbols-${difficulty}` : `legal-shuffle-${difficulty === 'gentle' ? 20 : 40}`
    const definition: Omit<ChallengeDefinition, 'id'> = { journeyWeek: week, journeyStep, calendarDate: week, timezone: 'UTC', gameId,
      seed: (Math.imul(number + 1, 2246822519) + Math.imul(journeyStep + 1, 3266489917) + offset) >>> 0,
      difficulty, contentId, generatorVersion: `journey-${gameId}-${trail}-v1`, completionRule: 'solve-or-win' }
    return { ...definition, id: challengeId(definition) }
  })
}
export const trailForDefinition = (definition: ChallengeDefinition): JourneyTrail | undefined => journeyTrails.find(trail =>
  definition.generatorVersion === (trail === 'classic' ? `journey-${definition.gameId}-v1` : `journey-${definition.gameId}-${trail}-v1`))
export const supportedJourneyChallenge = (definition: ChallengeDefinition): boolean => typeof definition.journeyWeek === 'string' && journeyTrails.flatMap(trail => journeyRouteDefinitions(definition.journeyWeek!, trail)).some(item =>
  (Object.keys(item) as (keyof ChallengeDefinition)[]).every(key => definition[key] === item[key]))
export const journeyProgress = (record: ProgressionRecord | null, week: string, trail: JourneyTrail = 'classic') => {
  const definitions = journeyRouteDefinitions(week, trail)
  const completed = definitions.filter(definition => {
    const receipt = record?.challenges[definition.id]
    return receipt && receipt.definition.id === definition.id && supportedJourneyChallenge(receipt.definition) && receipt.attemptsCompleted > 0
  }).map(definition => definition.id)
  return { definitions, completed, finished: definitions.length === 4 && completed.length === 4 }
}
export const collectedJourneyWeeks = (record: ProgressionRecord | null): string[] => [...new Set(Object.values(record?.challenges ?? {}).flatMap(receipt => supportedJourneyChallenge(receipt.definition) ? [receipt.definition.journeyWeek!] : []))].filter(week => journeyProgress(record, week).finished).sort().reverse()
export const collectedJourneyRoutes = (record: ProgressionRecord | null): { week: string; trail: JourneyTrail }[] => {
  const weeks = [...new Set(Object.values(record?.challenges ?? {}).flatMap(receipt => supportedJourneyChallenge(receipt.definition) ? [receipt.definition.journeyWeek!] : []))].sort().reverse()
  return weeks.flatMap(week => journeyTrails.filter(trail => journeyProgress(record, week, trail).finished).map(trail => ({ week, trail })))
}
