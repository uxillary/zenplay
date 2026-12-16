import { waitForGameWrites } from '../../persistence/pendingWrites.ts'
import { deleteActiveSave, loadActiveSave, type ActiveSaveLoadResult, type ContinueAvailability } from '../../persistence/gameSave.ts'
import { recordGameCompleted } from '../../persistence/statistics.ts'
import { recordSessionCompleted } from '../../progression/service.ts'
import { findSudokuPuzzle } from './model/puzzles.ts'
import { isSudokuComplete } from './model/rules.ts'
import { isSudokuState } from './model/persistence.ts'
import type { SudokuState } from './model/types.ts'

export const loadSudokuSave = async (): Promise<ActiveSaveLoadResult<SudokuState>> => {
  await waitForGameWrites('sudoku')
  const result = await loadActiveSave<SudokuState>('sudoku', isSudokuState)
  if (result.status !== 'loaded') return result
  const save = result.save
  const puzzle = findSudokuPuzzle(save.state.puzzleId)
  if (puzzle && isSudokuComplete(save.state, puzzle)) {
    const progressionRecorded = await recordSessionCompleted(save.sessionId, { gameId: 'sudoku', outcome: 'solved', puzzleId: save.state.puzzleId, difficulty: save.state.difficulty })
    const recorded = await recordGameCompleted('sudoku', save.sessionId, save.state.history.length, undefined, save.state.difficulty)
    if (!recorded || !progressionRecorded) return result
    await deleteActiveSave('sudoku')
    return { status: 'none' }
  }
  if (!puzzle) {
    await deleteActiveSave('sudoku')
    return { status: 'rejected' }
  }
  return result
}

export const hasResumableSudokuSave = async (): Promise<ContinueAvailability> => {
  const result: ActiveSaveLoadResult<SudokuState> = await loadSudokuSave()
  if (result.status !== 'loaded') return result.status
  const puzzle = findSudokuPuzzle(result.save.state.puzzleId)
  return puzzle && !isSudokuComplete(result.save.state, puzzle) ? 'available' : 'none'
}
