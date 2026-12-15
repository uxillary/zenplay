import assert from 'node:assert/strict'
import test from 'node:test'
import { checkFifteenInput } from './fifteenCheck.ts'
import { createSolvedFifteenState, moveFifteenTile } from '../games/fifteen/model/engine.ts'

test('checker distinguishes the impossible swap and the legal three-move finish', () => {
  assert.deepEqual(checkFifteenInput('1 2 3 4 5 6 7 8 9 10 11 12 13 15 14 0'), { tiles: [1,2,3,4,5,6,7,8,9,10,11,12,13,15,14,null], inversions: 1, gapRow: 1, solvable: false })
  const start = checkFifteenInput('1 2 3 4 5 6 7 8 9 10 15 11 13 14 0 12')!
  assert.equal(start.solvable, true)
  assert.equal(start.inversions, 6)
  let state = { tiles: start.tiles, moves: 0 }
  for (const index of [10,11,15]) state = moveFifteenTile(state, index)
  assert.deepEqual(state.tiles, createSolvedFifteenState().tiles)
})

test('checker rejects incomplete or repeated tiles and accepts pasted rows', () => {
  for (const input of ['', '1 2 3', '1 2 3 4 5 6 7 8 9 10 11 12 13 14 15 15', '1 2 3 4 5 6 7 8 9 10 11 12 13 14 15 16', '1 2 3 4 5 6 7 8 9 10 11 12 13 14 15 -0', '1 2 3 4 5 6 7 8 9 10 11 12 13 14 15 0x0']) assert.equal(checkFifteenInput(input), null)
  assert.equal(checkFifteenInput('1,2,3,4\n5,6,7,8\n9,10,11,12\n13,14,15,0')?.solvable, true)
})

test('checker preserves solvability through legal moves on different gap rows', () => {
  let state = createSolvedFifteenState()
  for (const index of [11,7,3,2,6,10,14,15]) {
    state = moveFifteenTile(state, index)
    assert.equal(checkFifteenInput(state.tiles.map(tile => tile ?? 0).join(' '))?.solvable, true)
  }
})
