import { loadActiveSave, type ContinueAvailability } from '../../persistence/gameSave.ts'
import { waitForGameWrites } from '../../persistence/pendingWrites.ts'
import { isFreeCellState, isFreeCellWon } from './model.ts'

export const loadFreeCellSave = async () => {
  await waitForGameWrites('freecell')
  return loadActiveSave('freecell', isFreeCellState)
}
export const hasResumableFreeCellSave = async (): Promise<ContinueAvailability> => {
  const result = await loadFreeCellSave()
  return result.status === 'loaded' ? isFreeCellWon(result.save.state) ? 'none' : 'available' : result.status
}
