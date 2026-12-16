import { evaluateAchievements } from './catalogue.ts'
import { findNonogramPuzzle } from '../games/nonograms/model.ts'
import { evaluateRewards, rewardSlots } from '../rewards/catalogue.ts'
import { isChallengeDefinition } from './challenges.ts'
import { dailyDefinitions, DAILY_VERSION, supportedChallenge, supportedDailyChallenge, validDate } from '../daily/catalogue.ts'
import type { GameplayEvent, GameResult, ProgressionRecord } from './types.ts'

const gameIds = ['solitaire', 'freecell', 'sudoku', 'pairs', 'word-search', 'noughts-crosses', 'fifteen', 'mahjong', 'flags', 'nonograms']
const object = (value: unknown): value is Record<string, unknown> => !!value && typeof value === 'object' && !Array.isArray(value)
const count = (value: unknown): value is number => Number.isSafeInteger(value) && (value as number) >= 0
const timestamp = (value: unknown): value is string => typeof value === 'string' && Number.isFinite(Date.parse(value))
const nonempty = (value: unknown): value is string => typeof value === 'string' && value.length > 0
const entriesValid = (value: unknown, check: (value: unknown) => boolean) => object(value) && Object.values(value).every(check)

export const emptyProgression = (playerId: string, now: string): ProgressionRecord => ({
  schemaVersion: 4, playerId, revision: 0, updatedAt: now,
  receipts: {}, games: {}, bests: {}, achievements: {}, entitlements: {}, challenges: {}, tables: {}, history: [],
  observations: { sudokuDifficulties: [], pairsBoardSizes: [], improvedGames: [] },
  equipment: {},
})

export const isGameplayEvent = (raw: unknown): raw is GameplayEvent => {
  if (!object(raw) || !gameIds.includes(raw.gameId as string) || !nonempty(raw.sessionId)) return false
  if (raw.type === 'game-started') return object(raw.context) && Object.values(raw.context).every(value => typeof value === 'string')
  if (raw.type !== 'game-completed') return false
  const event = raw as unknown as Extract<GameplayEvent, { type: 'game-completed' }>
  if (event.challenge !== undefined && !isChallengeDefinition(event.challenge, event.gameId)) return false
  if (event.challenge?.journeyWeek !== undefined && (!supportedChallenge(event.challenge)
    || 'puzzleId' in event && event.puzzleId !== event.challenge.contentId
    || event.gameId === 'sudoku' && event.difficulty !== event.challenge.difficulty
    || event.gameId === 'pairs' && event.boardSize !== event.challenge.difficulty
    || event.gameId === 'word-search' && event.wordsFound !== 6)) return false
  switch (event.gameId) {
    case 'solitaire': return event.outcome === 'won' && count(event.moves)
    case 'freecell': return event.outcome === 'won' && count(event.moves)
    case 'mahjong': return event.outcome === 'won' && count(event.moves) && event.layout === 'turtle'
    case 'fifteen': return event.outcome === 'solved' && count(event.moves)
    case 'nonograms': return event.outcome === 'solved' && typeof event.puzzleId === 'string' && !!findNonogramPuzzle(event.puzzleId) && findNonogramPuzzle(event.puzzleId)?.size === event.size && count(event.moves) && count(event.hintsUsed)
    case 'sudoku': return event.outcome === 'solved' && nonempty(event.puzzleId) && ['easy', 'medium', 'hard'].includes(event.difficulty)
    case 'word-search': return event.outcome === 'solved' && nonempty(event.puzzleId) && nonempty(event.theme) && count(event.wordsFound)
    case 'pairs': return event.outcome === 'won' && count(event.turns) && ['easy', 'standard', 'more'].includes(event.boardSize)
    case 'flags': return event.outcome === 'completed' && nonempty(event.region) && (event.mode === 'practice'
      ? count(event.learned) && count(event.additionalAttempts)
      : ['classic', 'reverse'].includes(event.mode) && count(event.correct) && count(event.questions) && event.questions > 0 && event.correct <= event.questions)
    case 'noughts-crosses': return count(event.moves) && event.moves <= 9 && (event.mode === 'computer' || event.mode === 'two-players')
      && (event.mode !== 'computer' || event.difficulty === 'easy' || event.difficulty === 'standard')
      && (event.outcome === 'draw' ? event.winner === null
        : event.mode === 'two-players' ? event.outcome === 'two-player-win' && (event.winner === 'X' || event.winner === 'O')
          : event.outcome === 'won' ? event.winner === 'X' : event.outcome === 'lost' && event.winner === 'O')
  }
}

const observeEvent = (record: ProgressionRecord, event: GameplayEvent | ProgressionRecord['history'][number]): void => {
  if (event.type === 'game-completed') {
    if (event.gameId === 'sudoku' && !record.observations.sudokuDifficulties.includes(event.difficulty)) record.observations.sudokuDifficulties.push(event.difficulty)
    if (event.gameId === 'pairs' && !record.observations.pairsBoardSizes.includes(event.boardSize)) record.observations.pairsBoardSizes.push(event.boardSize)
  } else if (event.type === 'personal-best-improved' && ['fifteen', 'pairs', 'flags'].includes(event.gameId) && !record.observations.improvedGames.includes(event.gameId)) record.observations.improvedGames.push(event.gameId)
}

// Fail closed: never silently replace malformed data or an unknown future schema.
// V1→V2 adds table receipts. V2→V3 retains only facts evidenced by retained events;
// V3→V4 adds empty equipment, preserving entitlement receipts unchanged.
// No migration invents missing history, attendance or original unlock dates.
export const parseProgression = (raw: unknown): ProgressionRecord => {
  if (object(raw) && raw.schemaVersion === 1) raw = { ...raw, schemaVersion: 2, tables: {} }
  if (!object(raw) || ![2, 3, 4].includes(raw.schemaVersion as number) || !nonempty(raw.playerId) || !count(raw.revision) || !timestamp(raw.updatedAt)
    || !entriesValid(raw.receipts, receipt => object(receipt) && (receipt.startedAt === undefined || timestamp(receipt.startedAt)) && (receipt.completedAt === undefined || timestamp(receipt.completedAt)))
    || !object(raw.games) || !Object.entries(raw.games).every(([id, game]) => gameIds.includes(id) && object(game) && count(game.started) && count(game.completed) && entriesValid(game.outcomes, count))
    || !entriesValid(raw.bests, best => object(best) && count(best.value) && nonempty(best.sessionId) && timestamp(best.achievedAt))
    || !entriesValid(raw.achievements, achievement => object(achievement) && count(achievement.progress) && (achievement.unlockedAt === undefined || timestamp(achievement.unlockedAt)) && (achievement.recognizedAt === undefined || timestamp(achievement.recognizedAt)))
    || raw.schemaVersion !== 2 && (!object(raw.observations) || !['sudokuDifficulties', 'pairsBoardSizes', 'improvedGames'].every(key => Array.isArray((raw.observations as Record<string, unknown>)[key]) && new Set((raw.observations as Record<string, string[]>)[key]).size === (raw.observations as Record<string, string[]>)[key].length)
      || !(raw.observations.sudokuDifficulties as unknown[]).every(value => ['easy', 'medium', 'hard'].includes(value as string))
      || !(raw.observations.pairsBoardSizes as unknown[]).every(value => ['easy', 'standard', 'more'].includes(value as string))
      || !(raw.observations.improvedGames as unknown[]).every(value => ['fifteen', 'pairs', 'flags'].includes(value as string)))
    || !entriesValid(raw.entitlements, reward => object(reward) && timestamp(reward.unlockedAt) && (reward.source === undefined || reward.source === 'legacy' || reward.source === 'achievement' ? nonempty(reward.sourceAchievement) : reward.source === 'gameplay' && nonempty(reward.sourceRequirement)) && (reward.recognisedFromHistory === undefined || typeof reward.recognisedFromHistory === 'boolean'))
    || raw.schemaVersion === 4 && (!object(raw.equipment) || !Object.entries(raw.equipment).every(([slot, item]) => rewardSlots.includes(slot as typeof rewardSlots[number]) && object(item) && nonempty(item.rewardId) && timestamp(item.equippedAt)))
    || !entriesValid(raw.challenges, challenge => object(challenge) && object(challenge.definition) && isChallengeDefinition(challenge.definition, challenge.definition.gameId as GameResult['gameId']) && timestamp(challenge.completedAt) && nonempty(challenge.firstSessionId) && count(challenge.attemptsCompleted))
    || !object(raw.tables) || !Object.entries(raw.tables).every(([date, table]) => validDate(date) && object(table) && timestamp(table.completedAt) && nonempty(table.catalogueVersion) && Array.isArray(table.challengeIds) && table.challengeIds.length === 3 && table.challengeIds.every(nonempty))
    || !Array.isArray(raw.history) || raw.history.length > 100 || !raw.history.every(item => object(item) && nonempty(item.id) && timestamp(item.occurredAt)
      && (isGameplayEvent(item) || item.type === 'daily-table-completed' && typeof item.calendarDate === 'string' && validDate(item.calendarDate) || gameIds.includes(item.gameId as string) && nonempty(item.sessionId) && (item.type === 'personal-best-improved' && nonempty(item.metric) && count(item.value) || item.type === 'challenge-completed' && nonempty(item.challengeId))))) {
    throw new Error('Unsupported or damaged progression data')
  }
  const migrated = structuredClone(raw) as unknown as ProgressionRecord
  if (raw.schemaVersion === 2) {
    migrated.observations = { sudokuDifficulties: [], pairsBoardSizes: [], improvedGames: [] }
    for (const event of migrated.history) observeEvent(migrated, event)
  }
  if (raw.schemaVersion !== 4) migrated.equipment = {}
  migrated.schemaVersion = 4
  return migrated
}

const bestMetric = (event: GameResult): { key: string; value: number; higher: boolean } | undefined => {
  if (event.gameId === 'fifteen') return { key: 'fifteen/moves', value: event.moves, higher: false }
  // Solitaire draw mode can change during a hand; don't compare incompatible hands.
  if (event.gameId === 'pairs') return { key: `pairs/${event.boardSize}/turns`, value: event.turns, higher: false }
  if (event.gameId === 'flags' && event.mode !== 'practice') return { key: `flags/${event.mode}/${event.region}/${event.questions}/correct`, value: event.correct, higher: true }
}

export const applyGameplayEvent = (record: ProgressionRecord, event: GameplayEvent, now: string): { record: ProgressionRecord; unlockedIds: string[]; duplicate: boolean } => {
  if (!isGameplayEvent(event) || !timestamp(now)) throw new Error('Invalid gameplay event')
  const key = JSON.stringify([event.gameId, event.sessionId])
  const receipt = record.receipts[key] ?? {}
  const phase = event.type === 'game-started' ? 'startedAt' : 'completedAt'
  if (receipt[phase]) return { record, unlockedIds: [], duplicate: true }
  const next = structuredClone(record)
  observeEvent(next, event)
  next.receipts[key] = { ...receipt, [phase]: now }
  const game = next.games[event.gameId] ?? { started: 0, completed: 0, outcomes: {} }
  next.games[event.gameId] = game
  const id = `${key}/${phase}`
  next.history.push({ ...event, id, occurredAt: now })
  if (event.type === 'game-started') game.started++
  else {
    // A replay is a genuine attempt, but not another puzzle accomplishment.
    if (!event.challenge || !next.challenges[event.challenge.id]) {
      game.completed++
      const outcome = event.gameId === 'flags' ? `${event.mode}-completed` : event.outcome
      game.outcomes[outcome] = (game.outcomes[outcome] ?? 0) + 1
    }
    // Daily replays cannot replace ordinary personal bests with a known puzzle.
    const metric = event.challenge ? undefined : bestMetric(event)
    if (metric) {
      const previous = next.bests[metric.key]
      if (!previous || (metric.higher ? metric.value > previous.value : metric.value < previous.value)) {
        next.bests[metric.key] = { value: metric.value, sessionId: event.sessionId, achievedAt: now }
        // A first result establishes a best; only a subsequent better result is an improvement.
        if (previous) {
          const improvement = { type: 'personal-best-improved' as const, id: `${id}/best`, occurredAt: now, gameId: event.gameId, sessionId: event.sessionId, metric: metric.key, value: metric.value }
          next.history.push(improvement)
          observeEvent(next, improvement)
        }
      }
    }
    if (event.challenge && (event.challenge.completionRule === 'finish' || event.outcome === 'won' || event.outcome === 'solved')) {
      const previous = next.challenges[event.challenge.id]
      next.challenges[event.challenge.id] = previous
        ? { ...previous, attemptsCompleted: previous.attemptsCompleted + 1 }
        : { definition: event.challenge, completedAt: now, firstSessionId: event.sessionId, attemptsCompleted: 1 }
      if (!previous) next.history.push({ type: 'challenge-completed', id: `${id}/challenge`, occurredAt: now, gameId: event.gameId, sessionId: event.sessionId, challengeId: event.challenge.id })
      if (supportedDailyChallenge(event.challenge) && !next.tables[event.challenge.calendarDate]) {
        const definitions = dailyDefinitions(event.challenge.calendarDate)
        if (definitions.length === 3 && definitions.every(definition => next.challenges[definition.id])) {
          next.tables[event.challenge.calendarDate] = { completedAt: now, challengeIds: definitions.map(definition => definition.id), catalogueVersion: DAILY_VERSION }
          next.history.push({ type: 'daily-table-completed', id: `table/${DAILY_VERSION}/${event.challenge.calendarDate}`, occurredAt: now, calendarDate: event.challenge.calendarDate })
        }
      }
    }
  }
  const unlockedIds = evaluateAchievements(next, now)
  evaluateRewards(next, now)
  next.history = next.history.slice(-100)
  next.revision++
  next.updatedAt = now
  return { record: next, unlockedIds, duplicate: false }
}
