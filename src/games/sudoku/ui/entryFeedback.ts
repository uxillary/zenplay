import { getBoxIndices, getColumnIndices, getRowIndices } from '../model/rules.ts'
import type { SudokuPuzzle, SudokuState } from '../model/types.ts'

export const sudokuEntryFeedback = (state: SudokuState, puzzle: SudokuPuzzle, cell: number, value: number): string => {
  const position = `row ${Math.floor(cell / 9) + 1}, column ${cell % 9 + 1}`
  if (state.showMistakes) {
    const units = [[getRowIndices(cell), 'row'], [getColumnIndices(cell), 'column'], [getBoxIndices(cell), 'box']] as const
    const duplicate = units.find(([indices]) => indices.some(index => index !== cell && state.values[index] === value))
    if (duplicate) return `${value} already appears in this ${duplicate[1]}. Try another number, or Undo.`
    if (value !== puzzle.solution[cell]) return `This entry in ${position} does not match the puzzle. Try another number, or Undo.`
  }
  return `Entered ${value} in ${position}.`
}
