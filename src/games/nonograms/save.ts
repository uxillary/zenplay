import { localDatabase } from '../../persistence/database.ts'
import { waitForGameWrites } from '../../persistence/pendingWrites.ts'
import type { GameSave } from '../../persistence/types.ts'
import type { ContinueAvailability } from '../../persistence/gameSave.ts'
import { isNonogramState, isNonogramSolved, type NonogramState } from './model.ts'

// Unknown/newer saves are kept. Only an explicit confirmed new-picture action replaces them.
export const loadNonogramSave = async (): Promise<{ status: 'none' } | { status: 'blocked' } | { status: 'loaded'; save: GameSave<NonogramState> }> => {
  await waitForGameWrites('nonograms')
  try {
    const raw = await localDatabase.getSave('nonograms')
    if (raw === undefined) return { status: 'none' }
    if (raw && typeof raw === 'object') {
      const save = raw as GameSave
      if (save.schemaVersion === 1 && save.gameId === 'nonograms' && typeof save.sessionId === 'string' && save.sessionId && [save.createdAt, save.updatedAt].every(value => typeof value === 'string' && Number.isFinite(Date.parse(value))) && isNonogramState(save.state)) return { status: 'loaded', save: save as GameSave<NonogramState> }
    }
    return { status: 'blocked' }
  } catch { return { status: 'blocked' } }
}
export const hasResumableNonogramSave = async (): Promise<ContinueAvailability> => {
  const result = await loadNonogramSave()
  return result.status === 'loaded' ? isNonogramSolved(result.save.state) ? 'none' : 'available' : result.status === 'blocked' ? 'rejected' : 'none'
}
