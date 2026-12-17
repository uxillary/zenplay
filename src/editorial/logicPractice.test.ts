import assert from 'node:assert/strict'
import test from 'node:test'
import { analysePracticeLine, practiceMahjongTiles } from './logicPractice.ts'
import { isMahjongTileFree } from '../games/mahjong/model/engine.ts'
import { lineClues } from '../games/nonograms/model.ts'

test('overlap examples find only forced squares, not uncertain edges', () => {
  const seven = analysePracticeLine(10, '7', Array(10).fill(0))
  assert.equal(seven.patterns.length, 4)
  assert.deepEqual(seven.certain, [0,0,0,1,1,1,1,0,0,0])
  const groups = analysePracticeLine(5, '2, 1', Array(5).fill(0))
  assert.equal(groups.patterns.length, 3)
  assert.deepEqual(groups.certain, [0,1,0,0,0])
  assert.deepEqual(analysePracticeLine(10, '5', Array(10).fill(0)).certain, Array(10).fill(0))
  assert.deepEqual(analysePracticeLine(5, '0', Array(5).fill(0)).certain, Array(5).fill(2))
})
test('crosses narrow arrangements; contradictions produce no false deduction', () => {
  assert.equal(analysePracticeLine(10, '7', [2,0,0,0,0,0,0,0,0,0]).patterns.length, 3)
  const impossible = analysePracticeLine(5, '5', [2,0,0,0,0])
  assert.equal(impossible.error, null); assert.equal(impossible.patterns.length, 0)
  assert.deepEqual(impossible.certain, Array(5).fill(0))
  for (const text of ['', '2x1', '-1', '0 2', '6', '3 3', '1,', '9999999999999999']) assert.ok(analysePracticeLine(5, text, Array(5).fill(0)).error, text)
})
test('all five-square clues agree with every independent bit-pattern arrangement', () => {
  const arrangements = Array.from({ length: 32 }, (_, mask) => Array.from({ length: 5 }, (_, i) => mask >> i & 1))
  const clues = [...new Set(arrangements.map(line => lineClues(line).join(' ')))]
  for (const clue of clues) {
    const expected = arrangements.filter(line => lineClues(line).join(' ') === clue)
    const result = analysePracticeLine(5, clue, Array(5).fill(0))
    assert.equal(result.patterns.length, expected.length)
    assert.deepEqual(result.certain, Array.from({ length: 5 }, (_, i) => expected.every(line => line[i] === 1) ? 1 : expected.every(line => line[i] === 0) ? 2 : 0))
  }
})
test('schematic blockers follow the live Mahjong engine for every switch combination', () => {
  for (const left of [false, true]) for (const right of [false, true]) for (const above of [false, true]) {
    const tiles = practiceMahjongTiles(left, right, above)
    assert.equal(isMahjongTileFree(tiles[0], tiles), !above && (!left || !right))
    assert.equal(tiles.length, 1 + Number(left) + Number(right) + Number(above))
  }
})
