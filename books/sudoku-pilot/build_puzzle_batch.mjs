import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { generate, grade, equivalenceFingerprint } from './puzzle-tools.mjs'

const out = new URL('../../output/books/zenplay-sudoku-batch-01/', import.meta.url)
await mkdir(out, { recursive: true })
const quotas = { Easy: 40, Medium: 40, Challenging: 20 }
const accepted = Object.fromEntries(Object.keys(quotas).map(key => [key, []]))
const fingerprints = new Set()
const stats = { attempted: 0, unsupported: 0, fingerprintCollisions: 0, filledTier: 0 }
for (let attempt = 0; attempt < 5000 && Object.keys(quotas).some(key => accepted[key].length < quotas[key]); attempt++) {
  // Plenty of gentle starters, then denser reasoning rather than more volume.
  const targets = accepted.Easy.length < 40 ? [38, 36, 34] : accepted.Medium.length < 40 ? [30, 28, 27] : [26, 25, 24]
  const puzzle = generate(120126000 + attempt, targets[attempt % targets.length])
  stats.attempted++
  const result = grade(puzzle.givens)
  if (!result.solved) { stats.unsupported++; continue }
  assert.deepEqual(result.board, puzzle.solution)
  const difficulty = result.tier === 1 ? 'Easy' : result.tier === 2 ? 'Medium' : 'Challenging'
  if (accepted[difficulty].length >= quotas[difficulty]) { stats.filledTier++; continue }
  const fingerprint = equivalenceFingerprint(puzzle.givens)
  if (fingerprints.has(fingerprint)) { stats.fingerprintCollisions++; continue }
  fingerprints.add(fingerprint)
  accepted[difficulty].push({ ...puzzle, difficulty, fingerprint, grade: { tier: result.tier, score: result.score, counts: result.counts, trace: result.trace } })
  if (Object.values(accepted).flat().length % 10 === 0) console.log(`Accepted ${Object.values(accepted).flat().length}: ${Object.entries(accepted).map(([k,v]) => `${k} ${v.length}`).join(', ')}`)
}
for (const key of Object.keys(quotas)) assert.equal(accepted[key].length, quotas[key], `Quota not reached for ${key}`)
let index = 0
const puzzles = Object.values(accepted).flatMap(group => group.sort((a, b) => a.grade.score - b.grade.score).map(p => ({ id: `ZP-S01-${String(++index).padStart(3, '0')}`, number: index, ...p })))
const data = {
  version: 1, batch: 'ZP-S01', stage: 'puzzle-content-review', plannedPuzzles: 100, counts: quotas,
  method: 'Seeded randomized backtracking from an empty grid; rotationally symmetric clue removal with solution counting; fixed logical grading ladder. No puzzle content taken from external books.',
  grading: { Easy: 'Solves with naked singles only.', Medium: 'Naked singles stall; adding hidden singles solves it.', Challenging: 'Singles stall; locked candidates and/or naked pairs complete the solve without guessing.', caveat: 'Internal reproducible grades, not a universal difficulty standard or a human playtest. Within-grade score is an editorial ordering heuristic.' },
  duplicateScreen: 'All retained conservative equivalence fingerprints differ. Fingerprint collisions are discarded even if puzzles might be distinct. Covers digit renaming, legal row/column/band/stack permutations and transposition, including rotations/reflections.',
  stats, puzzles,
}
const json = JSON.stringify(data, null, 2) + '\n'
await writeFile(new URL('puzzles.json', out), json)
// Row separators keep spreadsheet apps from rounding an 81-digit numeric field.
const rows = grid => Array.from({ length: 9 }, (_, i) => grid.slice(i*9, i*9+9).join('')).join('/')
await writeFile(new URL('puzzles.csv', out), 'number,id,difficulty,clues,strongest_technique,givens_rows,solution_rows\n' + puzzles.map(p => [p.number, p.id, p.difficulty, p.clues, p.grade.tier === 4 ? 'naked-pair' : p.grade.tier === 3 ? 'locked-candidate' : p.grade.tier === 2 ? 'hidden-single' : 'naked-single', rows(p.givens), rows(p.solution)].join(',')).join('\n') + '\n')
await writeFile(new URL('batch-summary.json', out), JSON.stringify({ counts: quotas, stats, sha256: createHash('sha256').update(json).digest('hex'), clueRange: [Math.min(...puzzles.map(p => p.clues)), Math.max(...puzzles.map(p => p.clues))], uploadReady: false }, null, 2))
console.log(JSON.stringify({ counts: quotas, stats, output: out.href }, null, 2))
