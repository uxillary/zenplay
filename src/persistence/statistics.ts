import { localDatabase, type PersistenceDatabase } from './database.ts'
import { STATISTICS_SCHEMA_VERSION, type GameStatistics } from './types.ts'
import { createSessionId } from './gameSave.ts'

const emptyStatistics = (gameId: string): GameStatistics => ({
  schemaVersion: STATISTICS_SCHEMA_VERSION,
  gameId,
  gamesStarted: 0,
  gamesCompleted: 0,
  totalMoves: 0,
  bestMoves: null,
  lastCompletedSessionId: null,
  completionBreakdown: {},
})

const isNonNegativeInteger = (value: unknown): value is number => Number.isSafeInteger(value) && (value as number) >= 0

const parseStatistics = (value: unknown, gameId: string): GameStatistics => {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return emptyStatistics(gameId)
  const source = value as Record<string, unknown>
  if (source.schemaVersion !== STATISTICS_SCHEMA_VERSION || source.gameId !== gameId) return emptyStatistics(gameId)
  return {
    ...emptyStatistics(gameId),
    ...(source.continuity ? { continuity: source.continuity as GameStatistics['continuity'] } : {}),
    gamesStarted: isNonNegativeInteger(source.gamesStarted) ? source.gamesStarted : 0,
    gamesCompleted: isNonNegativeInteger(source.gamesCompleted) ? source.gamesCompleted : 0,
    totalMoves: isNonNegativeInteger(source.totalMoves) ? source.totalMoves : 0,
    bestMoves: source.bestMoves === null || isNonNegativeInteger(source.bestMoves) ? source.bestMoves as number | null : null,
    lastCompletedSessionId: typeof source.lastCompletedSessionId === 'string' ? source.lastCompletedSessionId : null,
    completionBreakdown: typeof source.completionBreakdown === 'object' && source.completionBreakdown !== null && !Array.isArray(source.completionBreakdown)
      ? Object.fromEntries(Object.entries(source.completionBreakdown).filter((entry): entry is [string, number] => isNonNegativeInteger(entry[1])))
      : {},
  }
}

const updateStatistics = async (
  gameId: string,
  update: (current: GameStatistics) => GameStatistics,
  database: PersistenceDatabase,
): Promise<GameStatistics | null> => {
  try {
    return await database.updateStatistics(gameId, (raw) => update(parseStatistics(raw, gameId)))
  } catch {
    return null
  }
}

export const readStatistics = async (
  gameId: string,
  database: PersistenceDatabase = localDatabase,
): Promise<GameStatistics> => {
  try {
    const result = parseStatistics(await database.getStatistics(gameId), gameId)
    // Public display contract remains unchanged; the durable ledger stays in IndexedDB.
    delete result.continuity
    return result
  } catch {
    return emptyStatistics(gameId)
  }
}

export const clearAllStatistics = async (
  database: PersistenceDatabase = localDatabase,
): Promise<boolean> => {
  try {
    await database.clearStatistics()
    return true
  } catch {
    return false
  }
}

export const recordGameStarted = (
  gameId: string,
  database: PersistenceDatabase = localDatabase,
  sessionId = createSessionId(),
): Promise<GameStatistics | null> => updateStatistics(
  gameId,
  (current) => {
    const base = { ...current }; delete base.continuity
    const ledger = current.continuity ?? { base, events: {} }
    const key = `start/${sessionId}`
    return ledger.events[key] ? current : { ...current, gamesStarted: current.gamesStarted + 1,
      continuity: { base: ledger.base, events: { ...ledger.events, [key]: { type: 'started' } } } }
  },
  database,
)

export const recordGameCompleted = (
  gameId: string,
  sessionId: string,
  moves: number,
  database: PersistenceDatabase = localDatabase,
  category?: string,
): Promise<GameStatistics | null> => updateStatistics(
  gameId,
  (current) => current.lastCompletedSessionId === sessionId || current.continuity?.events[`complete/${sessionId}`]
    ? current
    : {
        ...current,
        continuity: {
          base: current.continuity?.base ?? Object.fromEntries(Object.entries(current).filter(([key]) => key !== 'continuity')) as Omit<GameStatistics, 'continuity'>,
          events: { ...current.continuity?.events, [`complete/${sessionId}`]: { type: 'completed', moves, ...(category ? { category } : {}) } },
        },
        gamesCompleted: current.gamesCompleted + 1,
        totalMoves: current.totalMoves + moves,
        bestMoves: current.bestMoves === null ? moves : Math.min(current.bestMoves, moves),
        lastCompletedSessionId: sessionId,
        completionBreakdown: category
          ? { ...current.completionBreakdown, [category]: (current.completionBreakdown[category] ?? 0) + 1 }
          : current.completionBreakdown,
      },
  database,
)
