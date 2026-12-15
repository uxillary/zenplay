import assert from 'node:assert/strict'
import test from 'node:test'
import { createFreeCell, transferLimit, type FreeCellBoard } from '../games/freecell/model.ts'
import { freecellMoveCapacity } from './freecellMoveCapacity.ts'

test('the teaching calculation agrees with the game engine for every selectable space combination', () => {
  const deck = createFreeCell(() => .5).tableau.flat()
  for (let cells = 0; cells <= 4; cells++) for (let columns = 0; columns <= 7; columns++) {
    const remaining = [...deck]
    const board: FreeCellBoard = {
      cells: Array.from({ length: 4 }, (_, index) => index < cells ? null : remaining.pop()!),
      tableau: Array.from({ length: 8 }, (_, index) => index < columns ? [] : [remaining.pop()!]),
      foundations: [[], [], [], []],
    }
    board.tableau[columns].push(...remaining)
    for (const emptyDestination of columns === 0 ? [false] : columns === 7 ? [true] : [false, true]) {
      const actual = freecellMoveCapacity(cells, columns, emptyDestination)
      const expected = transferLimit(board, { type: 'tableau', index: emptyDestination ? 0 : columns })
      assert.equal(actual.spaceLimit, expected)
      assert.equal(actual.runLimit, Math.min(13, expected))
    }
  }
})

test('an empty destination is excluded and impossible inputs are rejected', () => {
  assert.equal(freecellMoveCapacity(2, 1, false).runLimit, 6)
  assert.equal(freecellMoveCapacity(2, 1, true).runLimit, 3)
  for (const [cells, columns, empty] of [[-1, 0, false], [5, 0, false], [1.5, 0, false], [0, 8, false], [0, 0, true], [0, 7, false]] as const) {
    assert.throws(() => freecellMoveCapacity(cells, columns, empty), RangeError)
  }
})
