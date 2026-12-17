import { getBoxIndices, getColumnIndices, getRowIndices } from '../model/rules.ts'
import type { SudokuPuzzle, SudokuState } from '../model/types.ts'
import type { Language } from '../../../i18n/languages.ts'
import { translate } from '../../../i18n/pilotMessages.ts'

export const sudokuEntryFeedback = (state: SudokuState, puzzle: SudokuPuzzle, cell: number, value: number, language: Language = 'en'): string => {
  const values = { row: Math.floor(cell / 9) + 1, column: cell % 9 + 1, value }
  if (state.showMistakes) {
    const units = [[getRowIndices(cell), 'row'], [getColumnIndices(cell), 'column'], [getBoxIndices(cell), 'box']] as const
    const duplicate = units.find(([indices]) => indices.some(index => index !== cell && state.values[index] === value))
    if (duplicate) return translate(language, `{value} already appears in this ${duplicate[1]}. Try another number, or Undo.`, values)
    if (value !== puzzle.solution[cell]) return translate(language, 'This entry in row {row}, column {column} does not match the puzzle. Try another number, or Undo.', values)
  }
  return translate(language, 'Entered {value} in row {row}, column {column}.', values)
}
