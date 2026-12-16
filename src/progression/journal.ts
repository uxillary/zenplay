import { gameCatalogue, type GameId } from '../app/gameCatalogue.ts'
import { achievements, isAchievementEarned } from './catalogue.ts'
import type { GameResult, ProgressionRecord } from './types.ts'
import { collectedJourneyRoutes, journeyRouteDefinitions, sceneForWeek } from '../journeys/catalogue.ts'

export const gameName = (id: GameId): string => gameCatalogue.find(game => game.id === id)!.name
export const recordedDate = (timestamp: string): string => new Date(timestamp).toISOString().slice(0, 10)
export const journalDate = (timestamp: string, short = false): string => new Intl.DateTimeFormat('en-GB', { timeZone: 'UTC', day: 'numeric', month: short ? 'short' : 'long', year: 'numeric' }).format(new Date(timestamp))
export const journalTime = (timestamp: string): string => new Intl.DateTimeFormat('en-GB', { timeZone: 'UTC', hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date(timestamp)) + ' UTC'
const titleCase = (value: string): string => value[0].toUpperCase() + value.slice(1)

export const resultDescription = (result: GameResult): string => {
  switch (result.gameId) {
    case 'solitaire': return `Hand won · ${result.moves} recorded moves`
    case 'freecell': return `FreeCell won · ${result.moves} recorded moves`
    case 'nonograms': return `${result.size} × ${result.size} picture solved · ${result.moves} moves · ${result.hintsUsed} hints`
    case 'mahjong': return `Turtle cleared · ${result.moves} pairs removed`
    case 'sudoku': return `${titleCase(result.difficulty)} puzzle solved`
    case 'word-search': return `${result.theme} · ${result.wordsFound} words found`
    case 'fifteen': return `Puzzle solved · ${result.moves} moves`
    case 'pairs': return `${({ easy: 6, standard: 8, more: 12 })[result.boardSize]} pairs found · ${result.turns} turns`
    case 'flags': return result.mode === 'practice' ? `Practice · ${result.learned} flags learned · ${result.additionalAttempts} extra attempts`
      : `${titleCase(result.mode)} · ${result.correct} of ${result.questions} correct`
    case 'noughts-crosses': return `${result.mode === 'computer' ? 'Computer round' : 'Two-player round'} · ${result.outcome === 'draw' ? 'Draw' : result.outcome === 'two-player-win' ? `${result.winner === 'X' ? 'Crosses' : 'Noughts'} won` : result.outcome === 'won' ? 'You won' : 'Computer won'}`
  }
}

export const describeBest = (metric: string, value: number): { label: string; result: string; gameId: GameId } | null => {
  const parts = metric.split('/')
  if (metric === 'fifteen/moves') return { gameId: 'fifteen', label: 'Fifteen Puzzle', result: `${value} moves` }
  if (parts[0] === 'pairs' && parts[2] === 'turns' && ['easy', 'standard', 'more'].includes(parts[1])) return { gameId: 'pairs', label: `Pairs · ${{ easy: 6, standard: 8, more: 12 }[parts[1] as 'easy']} pairs`, result: `${value} turns` }
  if (parts[0] === 'flags' && parts.at(-1) === 'correct' && ['classic', 'reverse'].includes(parts[1])) return { gameId: 'flags', label: `Flags · ${titleCase(parts[1])} · ${parts[2] === 'all' ? 'All countries' : parts[2]}`, result: `${value} of ${parts[3]} correct` }
  return null
}

export type JournalEntry = { id: string; occurredAt: string; kind: 'achievement' | 'game' | 'daily' | 'table' | 'best' | 'visit'; title: string; detail: string; gameId?: GameId; achievementId?: string; dailyDate?: string; journeyWeek?: string }

export const journalEntries = (record: ProgressionRecord | null): JournalEntry[] => {
  if (!record) return []
  const entries = new Map<string, JournalEntry>()
  const represented = new Set(record.history.filter(event => event.type === 'game-completed').map(event => JSON.stringify([event.gameId, event.sessionId])))
  for (const event of record.history) {
    const base = { id: event.id, occurredAt: event.occurredAt }
    if (event.type === 'game-started') entries.set(event.id, { ...base, kind: 'visit', gameId: event.gameId, title: `Opened ${gameName(event.gameId)}`, detail: event.context.journeyWeek ? `Weekly journey · ${event.context.journeyWeek}` : event.context.calendarDate ? `Daily Table · ${event.context.calendarDate}` : 'Free-play session started' })
    else if (event.type === 'game-completed') {
      const replay = event.challenge && record.challenges[event.challenge.id]?.firstSessionId !== event.sessionId
      const journeyWeek = event.challenge?.journeyWeek
      entries.set(event.id, { ...base, kind: journeyWeek ? 'game' : event.challenge ? 'daily' : 'game', gameId: event.gameId, title: gameName(event.gameId), detail: `${event.challenge ? `${replay ? 'Replay' : journeyWeek ? 'Journey stop' : 'Daily challenge'} · ${event.challenge.calendarDate} edition · ` : ''}${resultDescription(event)}`, ...(journeyWeek ? { journeyWeek } : event.challenge ? { dailyDate: event.challenge.calendarDate } : {}) })
    } else if (event.type === 'personal-best-improved') {
      const best = describeBest(event.metric, event.value)
      if (best) entries.set(`best:${event.metric}:${event.sessionId}`, { ...base, id: `best:${event.metric}:${event.sessionId}`, kind: 'best', gameId: event.gameId, title: 'A new personal best', detail: `${best.label} · ${best.result}` })
    }
    // First challenge/table completions also live in permanent receipts below.
  }
  for (const [id, challenge] of Object.entries(record.challenges)) {
    if (represented.has(JSON.stringify([challenge.definition.gameId, challenge.firstSessionId]))) continue
    const journeyWeek = challenge.definition.journeyWeek
    entries.set(`challenge:${id}`, { id: `challenge:${id}`, occurredAt: challenge.completedAt, kind: journeyWeek ? 'game' : 'daily', gameId: challenge.definition.gameId, title: `${gameName(challenge.definition.gameId)} ${journeyWeek ? 'journey stop' : 'daily challenge'}`, detail: `${challenge.definition.calendarDate} edition · First recorded completion`, ...(journeyWeek ? { journeyWeek } : { dailyDate: challenge.definition.calendarDate }) })
  }
  for (const [date, table] of Object.entries(record.tables)) entries.set(`table:${date}`, { id: `table:${date}`, occurredAt: table.completedAt, kind: 'table', title: 'A table well spent', detail: `All three challenges completed · ${date} edition`, dailyDate: date })
  for (const { week, trail } of collectedJourneyRoutes(record)) {
    const occurredAt = journeyRouteDefinitions(week, trail).map(definition => record.challenges[definition.id].completedAt).sort((a,b) => Date.parse(a) - Date.parse(b)).at(-1)!
    entries.set(`journey:${week}${trail === 'classic' ? '' : `:${trail}`}`, { id: `journey:${week}${trail === 'classic' ? '' : `:${trail}`}`, occurredAt, kind: 'game', journeyWeek: week, title: 'A journey to keep', detail: `${sceneForWeek(week, trail).name} · Four stops complete · Keepsake collected` })
  }
  for (const [metric, best] of Object.entries(record.bests)) {
    const key = `best:${metric}:${best.sessionId}`
    const label = describeBest(metric, best.value)
    if (label && !entries.has(key) && !represented.has(JSON.stringify([label.gameId, best.sessionId]))) entries.set(key, { id: key, occurredAt: best.achievedAt, kind: 'best', gameId: label.gameId, title: 'Personal best set', detail: `${label.label} · ${label.result}` })
  }
  for (const achievement of achievements) {
    const earned = record.achievements[achievement.id]
    if (earned?.unlockedAt) entries.set(`achievement:${achievement.id}`, { id: `achievement:${achievement.id}`, occurredAt: earned.unlockedAt, kind: 'achievement', achievementId: achievement.id, title: achievement.title, detail: achievement.description })
  }
  return [...entries.values()].sort((a, b) => Date.parse(b.occurredAt) - Date.parse(a.occurredAt) || a.id.localeCompare(b.id))
}

export const collectionSummary = (record: ProgressionRecord | null) => ({
  earned: achievements.filter(achievement => isAchievementEarned(record?.achievements[achievement.id])).length,
  total: achievements.length,
  completedGames: Object.values(record?.games ?? {}).reduce((sum, game) => sum + game.completed, 0),
  completedTables: Object.keys(record?.tables ?? {}).length,
})
