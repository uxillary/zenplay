import test from 'node:test'
import assert from 'node:assert/strict'
import { createMahjongState, getAvailableMahjongPairs, getMahjongTilePosition, removeMahjongPair } from '../model/engine.ts'
import { getMahjongBoardGeometry, getMahjongBoardWidth } from './boardGeometry.ts'

test('render bounds include every footprint, its depth and outer breathing room', () => {
  const state = createMahjongState(() => .5)
  const bounds = getMahjongBoardGeometry(state.tiles)
  for (const tile of state.tiles) {
    const p = getMahjongTilePosition(tile)
    assert.ok(p.x - bounds.left >= .59)
    assert.ok(p.y - bounds.top >= .59)
    assert.ok(p.x + 1 <= bounds.left + bounds.columns - .59)
    assert.ok(p.y + 1 <= bounds.top + bounds.rows - .59)
  }
  const pair = getAvailableMahjongPairs(state)[0]
  assert.deepEqual(getMahjongBoardGeometry(removeMahjongPair(state, ...pair).tiles), bounds)
})

test('comfortable view retains 52px faces; overview fits width and height without distortion', () => {
  const g = getMahjongBoardGeometry(createMahjongState(() => .5).tiles)
  for (const [width, height] of [[298, 400], [368, 540], [746, 650], [1400, 650], [820, 240]]) {
    const fit = getMahjongBoardWidth(width, height, g.ratio, g.columns, false)
    assert.ok(fit <= width && fit / g.ratio <= height + .01)
    const enlarged = getMahjongBoardWidth(width, height, g.ratio, g.columns, true)
    assert.ok(enlarged / g.columns - 2 >= 52 - .01)
  }
})
