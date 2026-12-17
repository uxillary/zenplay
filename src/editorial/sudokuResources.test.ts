import assert from 'node:assert/strict'
import test from 'node:test'
import { printableSudoku } from './printableSudoku.ts'
import { pointingPairExample as example } from './pointingPairExample.ts'
import { countSolutions, getBoxIndices, getRowIndices, isValidPlacement, isValidPuzzle } from '../games/sudoku/model/rules.ts'

test('both fixed Sudoku print editions have exactly one solution and matching clues', () => {
  assert.deepEqual(printableSudoku.map(puzzle => puzzle.difficulty), ['easy', 'medium'])
  for (const puzzle of printableSudoku) {
    assert.equal(isValidPuzzle(puzzle.givens, puzzle.solution), true)
    assert.equal(countSolutions(puzzle.givens, 2), 1)
    assert.ok(puzzle.givens.some(value => value === 0))
  }
})

test('worked pointing pair contains all and only the box candidates, and eliminates only outside that box', () => {
  assert.equal(isValidPuzzle(example.values, example.solution), true)
  assert.equal(countSolutions(example.values, 2), 1)
  const box = getBoxIndices(example.boxStart)
  const allowsDigit = (cell: number) => example.values[cell] === 0 && isValidPlacement(example.values, cell, example.digit)
  assert.deepEqual(box.filter(allowsDigit), example.pair)
  assert.ok(example.pair.every(cell => Math.floor(cell / 9) === 1))
  assert.deepEqual(getRowIndices(example.pair[0]).filter(cell => !box.includes(cell) && allowsDigit(cell)), example.eliminations)
  for (const cell of example.eliminations) {
    assert.notEqual(example.solution[cell], example.digit)
    const impossible = [...example.values]; impossible[cell] = example.digit
    assert.equal(countSolutions(impossible, 2), 0)
  }
  // The pointing digit is not a confirmed value in both cells, nor a naked pair.
  assert.ok(example.pair.every(cell => [1,2,3,4,5,6,7,8,9].filter(digit => isValidPlacement(example.values, cell, digit)).length > 1))
})
