import assert from 'node:assert/strict'
import test from 'node:test'
import { createSudokuState } from '../model/engine.ts'
import { findSudokuPuzzle } from '../model/puzzles.ts'
import { sudokuEntryFeedback } from './entryFeedback.ts'

const puzzle = findSudokuPuzzle('easy-1')!
const cell = puzzle.givens.findIndex(value => value === 0)
test('Sudoku feedback distinguishes row, column and box duplicate entries', () => {
  for (const [other,unit] of [[36,'row'],[4,'column'],[30,'box']] as const) {
    const state = createSudokuState(puzzle.id)
    state.values.fill(0)
    state.values[other] = 8
    assert.match(sudokuEntryFeedback(state,puzzle,40,8),new RegExp(`already appears in this ${unit}`))
  }
})
test('Sudoku feedback respects Mistakes off, and separates wrong and matching entries', () => {
  const state = createSudokuState(puzzle.id)
  state.values.fill(0)
  const wrong = puzzle.solution[cell] % 9 + 1
  assert.match(sudokuEntryFeedback(state,puzzle,cell,wrong),/does not match/)
  assert.match(sudokuEntryFeedback(state,puzzle,cell,puzzle.solution[cell]),/^Entered/)
  state.showMistakes = false
  state.values[0] = wrong
  assert.match(sudokuEntryFeedback(state,puzzle,cell,wrong),/^Entered/)
})
