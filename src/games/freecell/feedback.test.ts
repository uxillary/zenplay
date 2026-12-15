import assert from 'node:assert/strict'
import test from 'node:test'
import { rejectedFreeCellMove } from './feedback.ts'
import { createFreeCell, type FreeCellMove } from './model.ts'
import type { Card } from '../solitaire/model/types.ts'

const card = (suit: Card['suit'], rank: Card['rank']): Card => ({ id: `${suit}-${rank}`, suit, rank, faceUp: true })
const move: FreeCellMove = { from: { type: 'tableau', index: 0 }, cardId: 'spades-7', to: { type: 'cell', index: 0 } }
test('FreeCell rejection distinguishes a run from an occupied single-card reserve', () => {
  const board = createFreeCell(() => .3)
  board.tableau[0] = [card('spades','7'),card('hearts','6')]
  assert.match(rejectedFreeCellMove(board,move), /holds one card/)
  board.tableau[0].pop()
  board.cells[0] = card('clubs','2')
  assert.match(rejectedFreeCellMove(board,move), /occupied/)
})
test('FreeCell foundation feedback names the actual suit and next missing rank', () => {
  const board = createFreeCell(() => .3)
  board.tableau[0] = [card('spades','7')]
  const to = { type: 'foundation' as const, index: 2 }
  assert.equal(rejectedFreeCellMove(board,{...move,to}), 'This foundation needs the Ace of hearts next.')
  board.foundations[2] = [card('hearts','A')]
  assert.equal(rejectedFreeCellMove(board,{...move,to}), 'This foundation needs the 2 of hearts next.')
})
test('FreeCell capacity feedback excludes the destination and separates rank/colour failures', () => {
  const board = createFreeCell(() => .3)
  board.tableau[0] = [card('spades','7'),card('hearts','6'),card('clubs','5')]
  board.tableau[1] = []
  board.tableau[2] = [card('hearts','8')]
  board.cells = [card('clubs','2'),card('clubs','3'),card('clubs','4'),null]
  assert.match(rejectedFreeCellMove(board,{...move,to:{type:'tableau',index:1}}), /run has 3 cards; the available space allows 2 here/)
  board.tableau[2] = [card('clubs','8')]
  assert.match(rejectedFreeCellMove(board,{...move,to:{type:'tableau',index:2}}), /alternating colours.*8 of clubs/)
})
