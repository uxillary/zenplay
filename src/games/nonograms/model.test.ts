import assert from 'node:assert/strict'
import test from 'node:test'
import { createHash } from 'node:crypto'
import { NONOGRAM_PUZZLES, createNonogramState, deduceNonogram, fitsLine, hintNonogram, isNonogramSolved, isNonogramState, lineClues, markNonogramCell, nonogramLineStates, undoNonogram } from './model.ts'
import { applyGameplayEvent, emptyProgression, isGameplayEvent, parseProgression } from '../../progression/model.ts'
import { validateValue } from '../../sync/validation.ts'

test('clues preserve run order, empty gaps and zero lines', () => {
  assert.deepEqual(lineClues([1, 1, 0, 1, 0]), [2, 1])
  assert.deepEqual(lineClues([0, 0, 0, 0, 0]), [0])
  assert.equal(fitsLine([1, 1, 0, 0, 0], [1, 1]).length, 0)
  assert.equal(fitsLine([1, 2, 1, 2, 2], [1, 1]).length, 1)
  assert.equal(fitsLine([0, 0, 0, 0, 0], [3]).length, 3)
})

test('all ten frozen pictures solve uniquely using row and column deductions alone', () => {
  assert.equal(NONOGRAM_PUZZLES.length, 10)
  assert.equal(new Set(NONOGRAM_PUZZLES.map(p => p.id)).size, 10)
  for (const puzzle of NONOGRAM_PUZZLES) {
    const deduced = deduceNonogram(puzzle)
    assert.deepEqual(deduced, puzzle.solution.map(v => v ? 1 : 2), puzzle.id)
    assert.equal(deduceNonogram(puzzle, Array(puzzle.size ** 2).fill(1)), null)
  }
  assert.equal(createHash('sha256').update(JSON.stringify(NONOGRAM_PUZZLES.map(({ id, solution }) => ({ id, solution })))).digest('hex'), 'b1ae6afad45a61270e27b5fd2a9cfa35937bb27bcea76a259f07ba068a462990')
})

test('marks, bounded Undo and counted hints keep independent snapshots', () => {
  const original = createNonogramState()
  assert.equal(markNonogramCell(original, -1, 1), original)
  const filled = markNonogramCell(original, 1, 1)
  const crossed = markNonogramCell(filled, 1, 2)
  assert.equal(original.cells[1], 0)
  assert.equal(crossed.cells[1], 2)
  assert.deepEqual(undoNonogram(crossed), filled)
  assert.deepEqual(undoNonogram(filled), original)
  const hinted = hintNonogram(original)
  assert.equal(hinted.index, 0)
  assert.equal(hinted.state.cells[0], 2)
  assert.equal(undoNonogram(hinted.state).hintsUsed, 1)
  let many = original
  for (let i = 0; i < 150; i++) many = markNonogramCell(many, 0, i % 2 ? 0 : 1)
  assert.equal(many.history.length, 100)
})

test('completion requires the exact filled picture; crosses are optional', () => {
  const puzzle = NONOGRAM_PUZZLES[0], state = createNonogramState(puzzle.id)
  assert.equal(isNonogramSolved(state), false)
  const solved = { ...state, cells: puzzle.solution.map(v => v ? 1 as const : 0 as const) }
  assert.equal(isNonogramSolved(solved), true)
  assert.equal(hintNonogram(solved).index, null)
  assert.equal(isNonogramSolved(markNonogramCell(solved, 0, 1)), false)
  const conflict = nonogramLineStates(markNonogramCell(state, 5, 2))
  assert.equal(conflict.rows[1].conflict, true)
  assert.equal(nonogramLineStates(solved).rows.every(line => line.complete), true)
})

test('save and continuity validation reject damaged and mismatched formats', () => {
  const state = createNonogramState()
  assert.equal(isNonogramState(state), true)
  for (const value of [null, [], { ...state, puzzleId: 'future' }, { ...state, cells: [0] }, { ...state, moves: -1 }, { ...state, hintsUsed: NaN }, { ...state, history: [{ cells: [], moves: 0 }] }]) assert.equal(isNonogramState(value), false)
  const now = '2026-12-16T12:00:00Z'
  const save = { schemaVersion: 1, gameId: 'nonograms', sessionId: 'picture-one', createdAt: now, updatedAt: now, state }
  assert.doesNotThrow(() => validateValue('save/nonograms', save))
  assert.throws(() => validateValue('save/nonograms', { ...save, schemaVersion: 2 }))
  assert.throws(() => validateValue('save/sudoku', save))
  assert.doesNotThrow(() => validateValue('stat/nonograms/complete/picture-one', { type: 'completed', moves: 25, category: state.puzzleId }))
})

test('completion statistics in progression deduplicate and survive reload parsing', () => {
  const now = '2026-12-16T12:00:00Z'
  const event = { type: 'game-completed' as const, gameId: 'nonograms' as const, sessionId: 'picture-one', outcome: 'solved' as const, puzzleId: NONOGRAM_PUZZLES[0].id, size: 5 as const, moves: 22, hintsUsed: 1 }
  assert.equal(isGameplayEvent(event), true)
  assert.equal(isGameplayEvent({ ...event, size: 10 }), false)
  assert.equal(isGameplayEvent({ ...event, puzzleId: 'future' }), false)
  const result = applyGameplayEvent(emptyProgression('local-player', now), event, now)
  assert.equal(result.record.games.nonograms?.completed, 1)
  assert.equal(applyGameplayEvent(result.record, event, now).duplicate, true)
  assert.deepEqual(parseProgression(result.record), result.record)
})
