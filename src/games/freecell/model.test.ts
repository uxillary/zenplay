import assert from 'node:assert/strict'
import test from 'node:test'
import { RANKS, SUITS, type Card } from '../solitaire/model/types.ts'
import { canMoveFreeCell, createFreeCell, freeCellHint, isFreeCellState, isFreeCellWon, moveFreeCell, replayFreeCell, transferLimit, undoFreeCell, type FreeCellBoard, type FreeCellLocation, type FreeCellState } from './model.ts'
import { validateValue } from '../../sync/validation.ts'
import { applyGameplayEvent, emptyProgression, isGameplayEvent } from '../../progression/model.ts'

const card = (suit: Card['suit'], rank: Card['rank']): Card => ({ id: `${suit}-${rank}`, suit, rank, faceUp: true })
const column = (index: number): FreeCellLocation => ({ type: 'tableau', index })
const cell = (index: number): FreeCellLocation => ({ type: 'cell', index })
const board = (): FreeCellBoard => ({ tableau: Array.from({ length: 8 }, () => []), cells: [null, null, null, null], foundations: [[], [], [], []] })

test('FreeCell deals all 52 unique face-up cards, 7/7/7/7/6/6/6/6, with four empty reserves', () => {
  const state = createFreeCell(() => .37)
  assert.deepEqual(state.tableau.map(pile => pile.length), [7,7,7,7,6,6,6,6])
  assert.equal(new Set(state.tableau.flat().map(card => card.id)).size, 52)
  assert.ok(state.tableau.flat().every(card => card.faceUp))
  assert.ok(isFreeCellState(state))
  assert.deepEqual(createFreeCell(() => .37), state)
})
test('FreeCell enforces exposed single cards, alternating runs, one-card cells and suit-ordered foundations', () => {
  const state = board()
  state.tableau[0] = [card('spades','7'), card('hearts','6'), card('clubs','5')]
  state.tableau[1] = [card('clubs','7')]
  state.tableau[2] = [card('hearts','7')]
  const move = { from: column(0), to: column(1), cardId: 'hearts-6' }
  assert.ok(canMoveFreeCell(state, move))
  assert.equal(canMoveFreeCell(state, { ...move, to: column(2) }), false)
  assert.equal(canMoveFreeCell(state, { ...move, to: cell(0) }), false)
  assert.ok(canMoveFreeCell(state, { ...move, cardId: 'clubs-5', to: cell(0) }))
  state.tableau[3] = [card('hearts','A')]
  assert.ok(canMoveFreeCell(state, { from: column(3), to: { type: 'foundation', index: 2 }, cardId: 'hearts-A' }))
  assert.equal(canMoveFreeCell(state, { from: column(3), to: { type: 'foundation', index: 0 }, cardId: 'hearts-A' }), false)
  assert.equal(canMoveFreeCell(state, { ...move, to: column(9) }), false)
  assert.equal(canMoveFreeCell(state, { ...move, from: column(-1) }), false)
})
test('FreeCell transfer capacity excludes an empty destination and does not count a column freed by the move', () => {
  const state = board()
  state.tableau.forEach((_, index) => { state.tableau[index] = [card('clubs','K')] })
  state.cells = [card('clubs','2'), card('clubs','3'), card('clubs','4'), null]
  state.tableau[0] = [card('spades','7'), card('hearts','6'), card('clubs','5')]
  state.tableau[1] = []
  assert.equal(transferLimit(state, column(2)), 4)
  assert.equal(transferLimit(state, column(1)), 2)
  assert.equal(canMoveFreeCell(state, { from: column(0), to: column(1), cardId: 'spades-7' }), false)
  assert.ok(canMoveFreeCell(state, { from: column(0), to: column(1), cardId: 'hearts-6' }))
})
test('FreeCell legal moves and Undo preserve the deck and initial deal; invalid moves are immutable', () => {
  let state = createFreeCell(() => .23)
  const original = structuredClone(state)
  const hint = freeCellHint(state)!
  assert.ok(hint && canMoveFreeCell(state, hint))
  state = moveFreeCell(state, hint)
  assert.ok(isFreeCellState(state))
  assert.equal(state.moves, 1)
  assert.deepEqual(original, undoFreeCell(state))
  assert.deepEqual(replayFreeCell(state), original)
  assert.equal(moveFreeCell(state, { ...hint, cardId: 'not-a-card' }), state)
  assert.deepEqual(original.initial, state.initial)
})
test('FreeCell saves reject duplicate cards, forged identities, damaged history and foundation gaps', () => {
  const state = createFreeCell()
  for (const change of [
    (value: FreeCellState) => { value.tableau[0][0] = value.tableau[1][0] },
    (value: FreeCellState) => { value.tableau[0][0].id = 'other-card' },
    (value: FreeCellState) => { value.tableau[0][0].faceUp = false },
    (value: FreeCellState) => { value.history.push(board()); value.moves = 1 },
    (value: FreeCellState) => { value.foundations[0].push(value.tableau[0].pop()!) },
  ]) {
    const damaged = structuredClone(state); change(damaged)
    assert.equal(isFreeCellState(damaged), false)
  }
})
test('FreeCell completes only with all four full suits and supports independent continuity and honest results', () => {
  const state: FreeCellState = { ...board(), initial: createFreeCell().initial, history: [], moves: 52 }
  state.foundations = SUITS.map(suit => RANKS.map(rank => card(suit,rank)))
  assert.ok(isFreeCellWon(state))
  assert.ok(isFreeCellState(state))
  const envelope = { schemaVersion: 1, gameId: 'freecell', sessionId: 'own-deal', createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(), state }
  assert.doesNotThrow(() => validateValue('save/freecell', envelope))
  assert.throws(() => validateValue('save/solitaire', envelope))
  assert.ok(isGameplayEvent({ type: 'game-completed', gameId: 'freecell', outcome: 'won', moves: 52, sessionId: 'own-deal' }))
  state.foundations[0].pop()
  assert.equal(isFreeCellWon(state), false)
})

test('FreeCell completion records once under its own identity without granting a Klondike-specific achievement', () => {
  const now = new Date().toISOString()
  const event = { type: 'game-completed', gameId: 'freecell', outcome: 'won', moves: 52, sessionId: 'own-freecell-result' } as const
  const record = applyGameplayEvent(emptyProgression('freecell-test', now), event, now).record
  assert.equal(record.games.freecell?.completed, 1)
  assert.equal(record.games.solitaire, undefined)
  assert.equal(record.achievements['solitaire-first']?.unlockedAt, undefined)
  assert.equal(applyGameplayEvent(record, event, now).record.games.freecell?.completed, 1)
})
