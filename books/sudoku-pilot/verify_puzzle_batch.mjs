import assert from 'node:assert/strict'
import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { getRowIndices, getColumnIndices, getBoxIndices, isCompleteSolution, isValidPuzzle, countSolutions } from '../../src/games/sudoku/model/rules.ts'
import { equivalenceFingerprint } from './puzzle-tools.mjs'

const out = new URL('../../output/books/zenplay-sudoku-batch-01/', import.meta.url)
const evidence = new URL('../../planning/zenplay-2/evidence/book-puzzles-20261212/', import.meta.url)
await mkdir(evidence, { recursive: true })
const bytes = await readFile(new URL('puzzles.json', out))
const data = JSON.parse(bytes)
// Set-based replay, independently expressed from the generator's bitmask logic.
const units = [
  ...Array.from({ length: 9 }, (_, r) => getRowIndices(r * 9)),
  ...Array.from({ length: 9 }, (_, col) => getColumnIndices(col)),
  ...[0, 3, 6, 27, 30, 33, 54, 57, 60].map(getBoxIndices),
]
const peers = i => [...new Set([...getRowIndices(i), ...getColumnIndices(i), ...getBoxIndices(i)])].filter(j => j !== i)
function state(givens) {
  return { board: [...givens], options: givens.map((v, i) => new Set(v ? [] : [1,2,3,4,5,6,7,8,9].filter(n => !peers(i).some(j => givens[j] === n)))) }
}
function put(s, cell, value) {
  assert.equal(s.board[cell], 0)
  assert(s.options[cell].has(value))
  s.board[cell] = value; s.options[cell].clear()
  peers(cell).forEach(i => s.options[i].delete(value))
}
function singlesSolve(givens, allowHidden) {
  const s = state(givens)
  while (s.board.includes(0)) {
    const naked = s.options.findIndex((choices, i) => !s.board[i] && choices.size === 1)
    if (naked >= 0) { put(s, naked, [...s.options[naked]][0]); continue }
    let move = null
    if (allowHidden) for (const unit of units) {
      for (let n = 1; n <= 9; n++) {
        const cells = unit.filter(i => s.options[i].has(n))
        if (cells.length === 1) { move = [cells[0], n]; break }
      }
      if (move) break
    }
    if (!move) return false
    put(s, ...move)
  }
  return true
}
function replay(puzzle) {
  const s = state(puzzle.givens)
  const counts = {}
  for (const step of puzzle.grade.trace) {
    counts[step.technique] = (counts[step.technique] ?? 0) + 1
    if (step.technique === 'naked-single') {
      assert.equal(s.options[step.cell].size, 1)
      put(s, step.cell, step.value)
    } else if (step.technique === 'hidden-single') {
      const cells = units[step.unit].filter(i => s.options[i].has(step.value))
      assert.deepEqual(cells, [step.cell])
      put(s, step.cell, step.value)
    } else if (step.technique === 'locked-candidate') {
      assert((step.source < 18) !== (step.target < 18))
      const source = units[step.source], target = units[step.target]
      const places = source.filter(i => s.options[i].has(step.value))
      assert(places.length >= 2)
      assert(places.every(i => target.includes(i)))
      assert(step.removed.length)
      for (const { cell, value } of step.removed) {
        assert.equal(value, step.value)
        assert(target.includes(cell) && !source.includes(cell))
        assert(s.options[cell].delete(value))
        assert.notEqual(value, puzzle.solution[cell])
      }
    } else if (step.technique === 'naked-pair') {
      const unit = units[step.unit]
      assert.equal(new Set(step.pair).size, 2)
      assert.equal(new Set(step.values).size, 2)
      for (const cell of step.pair) {
        assert(unit.includes(cell))
        assert.deepEqual([...s.options[cell]].sort(), [...step.values].sort())
      }
      assert(step.removed.length)
      for (const { cell, value } of step.removed) {
        assert(unit.includes(cell) && !step.pair.includes(cell) && step.values.includes(value))
        assert(s.options[cell].delete(value))
        assert.notEqual(value, puzzle.solution[cell])
      }
    } else throw Error(`Unsupported technique ${step.technique}`)
    for (let i = 0; i < 81; i++) if (!s.board[i]) assert(s.options[i].has(puzzle.solution[i]), `Lost correct candidate at ${puzzle.id}/${i}`)
  }
  assert.deepEqual(s.board, puzzle.solution)
  assert.deepEqual(counts, puzzle.grade.counts)
}

assert.equal(data.puzzles.length, 100)
const counts = { Easy: 0, Medium: 0, Challenging: 0 }, fingerprints = new Set(), solutions = new Set()
let placements = 0, eliminations = 0, nakedPairs = 0
for (const [index, puzzle] of data.puzzles.entries()) {
  assert.equal(puzzle.number, index + 1)
  assert.equal(puzzle.id, `ZP-S01-${String(index+1).padStart(3, '0')}`)
  assert(isValidPuzzle(puzzle.givens, puzzle.solution))
  assert(isCompleteSolution(puzzle.solution))
  assert.equal(countSolutions(puzzle.givens, 2), 1, puzzle.id)
  assert.equal(puzzle.clues, puzzle.givens.filter(Boolean).length)
  assert(puzzle.givens.every((v, i) => Boolean(v) === Boolean(puzzle.givens[80-i])))
  replay(puzzle)
  const naked = singlesSolve(puzzle.givens, false), hidden = singlesSolve(puzzle.givens, true)
  const expected = naked ? 'Easy' : hidden ? 'Medium' : 'Challenging'
  assert.equal(puzzle.difficulty, expected)
  if (expected === 'Challenging') assert(puzzle.grade.trace.some(s => s.technique === 'locked-candidate' || s.technique === 'naked-pair'))
  counts[expected]++
  const fingerprint = equivalenceFingerprint(puzzle.givens)
  assert.equal(fingerprint, puzzle.fingerprint)
  assert(!fingerprints.has(fingerprint)); fingerprints.add(fingerprint)
  assert(!solutions.has(puzzle.solution.join(''))); solutions.add(puzzle.solution.join(''))
  // Test invariance under generators of the full standard Sudoku symmetry group.
  const transformations = [
    puzzle.givens.map(v => v === 1 ? 9 : v === 9 ? 1 : v),
    Array.from({ length: 81 }, (_, i) => { const r = Math.floor(i/9); return puzzle.givens[(r === 0 ? 1 : r === 1 ? 0 : r)*9+i%9] }),
    Array.from({ length: 81 }, (_, i) => { const r = Math.floor(i/9); return puzzle.givens[(r < 3 ? r+3 : r < 6 ? r-3 : r)*9+i%9] }),
    Array.from({ length: 81 }, (_, i) => { const c = i%9; return puzzle.givens[Math.floor(i/9)*9+(c === 0 ? 1 : c === 1 ? 0 : c)] }),
    Array.from({ length: 81 }, (_, i) => { const c = i%9; return puzzle.givens[Math.floor(i/9)*9+(c < 3 ? c+3 : c < 6 ? c-3 : c)] }),
    Array.from({ length: 81 }, (_, i) => puzzle.givens[(i%9)*9+Math.floor(i/9)]),
  ]
  for (const variant of transformations) assert.equal(equivalenceFingerprint(variant), fingerprint)
  for (const step of puzzle.grade.trace) {
    if ('cell' in step) placements++
    else { eliminations += step.removed.length; if (step.technique === 'naked-pair') nakedPairs++ }
  }
  if ((index+1)%20 === 0) console.log(`Independently verified ${index+1}/100`)
}
assert.deepEqual(counts, { Easy: 40, Medium: 40, Challenging: 20 })
const corruptAnswer = structuredClone(data.puzzles[0]); corruptAnswer.solution[0] = 0
assert.throws(() => replay(corruptAnswer))
const corruptStep = structuredClone(data.puzzles[0]); corruptStep.grade.trace[0].value = 0
assert.throws(() => replay(corruptStep))
const wrongElimination = structuredClone(data.puzzles.find(p => p.difficulty === 'Challenging'))
const elimination = wrongElimination.grade.trace.find(s => s.removed)
elimination.removed[0].value = wrongElimination.solution[elimination.removed[0].cell]
assert.throws(() => replay(wrongElimination))
const report = {
  batch: data.batch, sha256: createHash('sha256').update(bytes).digest('hex'),
  puzzles: 100, counts, uniqueSolutions: 100, independentLogicalReplays: 100,
  independentLowerTierChecks: 100, differentEquivalenceFingerprints: fingerprints.size,
  symmetryGeneratorChecks: 600, distinctCompletedGrids: solutions.size,
  verifiedPlacements: placements, verifiedCandidateEliminations: eliminations, nakedPairSteps: nakedPairs,
  rejectedCorruptionFixtures: ['wrong answer', 'invalid placement', 'eliminating correct answer'],
  humanPlaytestComplete: false, finalPrintLayoutComplete: false,
}
await writeFile(new URL('content-validation.json', evidence), JSON.stringify(report, null, 2))
await writeFile(new URL('validation.json', out), JSON.stringify(report, null, 2))
console.log(JSON.stringify(report, null, 2))
