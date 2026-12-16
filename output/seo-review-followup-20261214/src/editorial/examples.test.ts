import assert from 'node:assert/strict'
import test from 'node:test'
import { followupArticles } from './followupArticles.ts'
import { isFifteenSolvable, isFifteenSolved, moveFifteenTile } from '../games/fifteen/model/engine.ts'
import { createNoughtsState, makeNoughtsMove } from '../games/noughtsCrosses/model/engine.ts'
import { getWordPath } from '../games/wordSearch/model/engine.ts'

test('the illustrated Fifteen positions distinguish an impossible swap from a legal three-move finish', () => {
  const diagrams = followupArticles.find(article => article.game === 'fifteen')!.sections.flatMap(section => section.diagram ? [section.diagram] : [])
  const tiles = diagrams.map(diagram => diagram.cells.map(cell => cell === '' ? null : Number(cell)))
  assert.equal(isFifteenSolvable(tiles[0]), false)
  assert.equal(isFifteenSolvable(tiles[1]), true)
  let state = { tiles: tiles[1], moves: 0 }
  for (const tile of [15, 11, 12]) {
    const next = moveFifteenTile(state, state.tiles.indexOf(tile))
    assert.notEqual(next, state, `The described slide of ${tile} must be legal`)
    state = next
  }
  assert.equal(state.moves, 3)
  assert.equal(isFifteenSolved(state), true)
})

test('the illustrated Tic-Tac-Toe fork is reachable and wins after every legal O reply', () => {
  const diagram = followupArticles.find(article => article.game === 'noughts-crosses')!.sections.find(section => section.diagram)!.diagram!
  let state = createNoughtsState()
  for (const index of [0, 4, 8, 6, 2]) state = makeNoughtsMove(state, index)
  assert.equal(state.status, 'playing')
  assert.equal(state.currentPlayer, 'O')
  assert.deepEqual(state.board, diagram.cells.map(cell => cell || null))
  for (const index of state.board.flatMap((cell, index) => cell === null ? [index] : [])) {
    const reply = makeNoughtsMove(state, index)
    assert.equal(reply.status, 'playing', 'O has no immediate win')
    assert.ok(reply.board.some((cell, index) => cell === null && makeNoughtsMove(reply, index).winner === 'X'))
  }
})

test('the word-search diagram spells LEAF along the legal highlighted diagonal in both selection directions', () => {
  const diagram = followupArticles.find(article => article.game === 'word-search')!.sections.find(section => section.diagram)!.diagram!
  const path = getWordPath({ row: 0, column: 0 }, { row: 3, column: 3 })!
  const indices = path.map(cell => cell.row * diagram.columns + cell.column)
  assert.deepEqual(indices, diagram.highlight)
  assert.equal(indices.map(index => diagram.cells[index]).join(''), 'LEAF')
  assert.deepEqual(getWordPath({ row: 3, column: 3 }, { row: 0, column: 0 }), [...path].reverse())
})
