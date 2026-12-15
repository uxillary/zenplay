import { challengeDatabase, type ChallengeDatabase } from '../persistence/database.ts'
import { trackGameWrites, waitForGameWrites } from '../persistence/pendingWrites.ts'
import type { ActiveSaveLoadResult } from '../persistence/gameSave.ts'
import type { GameSave } from '../persistence/types.ts'
import { recordGameplayEvent, recordSessionStarted } from '../progression/service.ts'
import type { ChallengeDefinition, GameResult, SessionContext } from '../progression/types.ts'
import { supportedChallenge } from './catalogue.ts'

export type ChallengePort<State> = {
  backLabel?: string
  definition: ChallengeDefinition
  initial: () => State
  load: () => Promise<ActiveSaveLoadResult<State>>
  save: (state: State, session: { sessionId: string; createdAt: string }) => Promise<boolean>
  remove: () => Promise<boolean>
  start: (sessionId: string, context: SessionContext) => Promise<boolean>
  complete: (sessionId: string, result: GameResult) => Promise<boolean>
  track: (writes: Promise<void>) => void
}

type ChallengeSave<State> = GameSave<State> & { definition: ChallengeDefinition }
const isRecord = (value: unknown): value is Record<string, unknown> => !!value && typeof value === 'object' && !Array.isArray(value)

export const createChallengePort = <State,>(definition: ChallengeDefinition, initial: () => State, validate: (value: unknown) => value is State, database: ChallengeDatabase = challengeDatabase): ChallengePort<State> => {
  if (!supportedChallenge(definition)) throw new Error('Unsupported challenge version or configuration')
  const key = `challenge:${definition.id}`
  let sessionIdentity: string | undefined
  const parse = (raw: unknown): ChallengeSave<State> => {
    if (!isRecord(raw) || raw.schemaVersion !== 1 || raw.gameId !== definition.gameId || !isRecord(raw.definition)
      || raw.definition.id !== definition.id || !supportedChallenge(raw.definition as ChallengeDefinition)
      || typeof raw.sessionId !== 'string' || !raw.sessionId
      || typeof raw.createdAt !== 'string' || !Number.isFinite(Date.parse(raw.createdAt))
      || typeof raw.updatedAt !== 'string' || !Number.isFinite(Date.parse(raw.updatedAt)) || !validate(raw.state)) throw new Error('Challenge save is damaged or uses an unsupported version')
    // Puzzle/configuration may never change within an attempt.
    const expected = initial() as Record<string, unknown>
    const state = raw.state as Record<string, unknown>
    if (['puzzleId', 'difficulty', 'boardSize'].some(field => field in expected && expected[field] !== state[field])) throw new Error('Challenge save configuration does not match')
    if ('cards' in expected && JSON.stringify(expected.cards) !== JSON.stringify(state.cards)) throw new Error('Challenge card order does not match')
    return raw as ChallengeSave<State>
  }
  return {
    ...(definition.journeyWeek ? { backLabel: 'Back to journey' } : {}),
    definition, initial,
    async load() {
      await waitForGameWrites(key)
      const raw = await database.get(definition.id)
      if (raw === undefined) return { status: 'none' }
      const save = parse(raw)
      sessionIdentity = save.sessionId
      return { status: 'loaded', save }
    },
    async save(state, session) {
      try {
        const raw = await database.get(definition.id)
        if (raw !== undefined) parse(raw) // Never overwrite unknown/future data.
        const save: ChallengeSave<State> = { schemaVersion: 1, gameId: definition.gameId, definition, ...session, state, updatedAt: new Date().toISOString() }
        parse(save)
        await database.put(definition.id, save)
        sessionIdentity = session.sessionId
        return true
      } catch { return false }
    },
    async remove() {
      try {
        const raw = await database.get(definition.id)
        if (raw !== undefined && parse(raw).sessionId !== sessionIdentity) return false
        await database.remove(definition.id)
        return true
      } catch { return false }
    },
    start: (sessionId, context) => {
      sessionIdentity = sessionId
      return recordSessionStarted(definition.gameId, sessionId, { ...context, challengeId: definition.id, calendarDate: definition.calendarDate, ...(definition.journeyWeek ? { journeyWeek: definition.journeyWeek } : {}) })
    },
    complete: (sessionId, result) => {
      if (result.gameId !== definition.gameId
        || ('puzzleId' in result && result.puzzleId !== definition.contentId)
        || (result.gameId === 'sudoku' && result.difficulty !== definition.difficulty)
        || (result.gameId === 'pairs' && result.boardSize !== definition.difficulty)) return Promise.resolve(false)
      return recordGameplayEvent({ type: 'game-completed', sessionId, ...result, challenge: definition })
    },
    track: writes => trackGameWrites(key, writes),
  }
}

export const resetChallengeSave = async (id: string, database: ChallengeDatabase = challengeDatabase): Promise<boolean> => {
  await waitForGameWrites(`challenge:${id}`)
  try { await database.remove(id); return true } catch { return false }
}
