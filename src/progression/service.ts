import { progressionDatabase, type ProgressionDatabase } from '../persistence/database.ts'
import { createSessionId } from '../persistence/gameSave.ts'
import { applyGameplayEvent, emptyProgression, parseProgression } from './model.ts'
import type { GameplayEvent, GameResult, SessionContext } from './types.ts'
import type { GameId } from '../app/gameCatalogue.ts'

type Notification = { type: 'unlocked'; ids: string[] } | { type: 'unavailable' } | { type: 'reset' }
const listeners = new Set<(notification: Notification) => void>()
export const subscribeProgression = (listener: (notification: Notification) => void): (() => void) => {
  listeners.add(listener)
  return () => { listeners.delete(listener) }
}
const notify = (notification: Notification) => { for (const listener of listeners) listener(notification) }

export const recordGameplayEvent = async (event: GameplayEvent, database: ProgressionDatabase = progressionDatabase, now = new Date().toISOString()): Promise<boolean> => {
  let unlockedIds: string[] = []
  try {
    await database.update(raw => {
      const current = raw === undefined ? emptyProgression(createSessionId(), now) : parseProgression(raw)
      const result = applyGameplayEvent(current, event, now)
      unlockedIds = result.unlockedIds
      return result.record
    })
    // Notify only after the whole transaction (receipts, awards and rewards) commits.
    if (database === progressionDatabase && unlockedIds.length) notify({ type: 'unlocked', ids: unlockedIds })
    return true
  } catch {
    if (database === progressionDatabase) notify({ type: 'unavailable' })
    return false
  }
}

export const recordSessionStarted = (gameId: GameId, sessionId: string, context: SessionContext = {}) =>
  recordGameplayEvent({ type: 'game-started', gameId, sessionId, context })

export const recordSessionCompleted = (sessionId: string, result: GameResult) =>
  recordGameplayEvent({ type: 'game-completed', sessionId, ...result })

export const readProgression = async (database: ProgressionDatabase = progressionDatabase) => {
  try {
    const raw = await database.read()
    return { status: 'available' as const, record: raw === undefined ? null : parseProgression(raw) }
  } catch { return { status: 'unavailable' as const, record: null } }
}

// Keep only receipt tombstones so restored/old sessions cannot earn credit again.
// Clearing all browser site data also removes these identities.
export const resetProgression = async (database: ProgressionDatabase = progressionDatabase): Promise<boolean> => {
  try {
    await database.update(raw => {
      const now = new Date().toISOString()
      if (raw === undefined) return emptyProgression(createSessionId(), now)
      // Explicit reset may recover malformed/future data; ordinary writes never do.
      let previous
      try { previous = parseProgression(raw) } catch { return emptyProgression(createSessionId(), now) }
      return { ...emptyProgression(previous.playerId, now), revision: previous.revision + 1, receipts: previous.receipts }
    })
    if (database === progressionDatabase) notify({ type: 'reset' })
    return true
  } catch { return false }
}
