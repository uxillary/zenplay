// Book-only generator and deterministic logical grader; does not affect the site.
export const UNITS = [
  ...Array.from({ length: 9 }, (_, r) => Array.from({ length: 9 }, (_, c) => r * 9 + c)),
  ...Array.from({ length: 9 }, (_, c) => Array.from({ length: 9 }, (_, r) => r * 9 + c)),
  ...Array.from({ length: 9 }, (_, b) => Array.from({ length: 9 }, (_, i) => (Math.floor(b / 3) * 3 + Math.floor(i / 3)) * 9 + (b % 3) * 3 + i % 3)),
]
const PEERS = Array.from({ length: 81 }, (_, i) => [...new Set(UNITS.filter(u => u.includes(i)).flat())].filter(j => i !== j))
const FULL = 511
const bits = mask => Array.from({ length: 9 }, (_, i) => i + 1).filter(n => mask & (1 << (n - 1)))
const pop = mask => bits(mask).length
export function random(seed) {
  return () => {
    seed |= 0; seed = (seed + 0x6D2B79F5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
const shuffle = (items, rng) => {
  items = [...items]
  for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1)); [items[i], items[j]] = [items[j], items[i]]
  }
  return items
}

// Randomized backtracking from an empty grid, rather than permuting one template.
export function search(source, limit = 2, rng = null) {
  const board = [...source], row = Array(9).fill(0), col = Array(9).fill(0), box = Array(9).fill(0)
  let count = 0, first = null
  const bindex = i => Math.floor(i / 27) * 3 + Math.floor((i % 9) / 3)
  for (let i = 0; i < 81; i++) if (board[i]) {
    const r = Math.floor(i / 9), c = i % 9, b = bindex(i), bit = 1 << (board[i] - 1)
    if ((row[r] | col[c] | box[b]) & bit) return { count: 0, first: null }
    row[r] |= bit; col[c] |= bit; box[b] |= bit
  }
  function visit() {
    if (count >= limit) return
    let cell = -1, options = 0, fewest = 10
    for (let i = 0; i < 81; i++) if (!board[i]) {
      const mask = FULL & ~(row[Math.floor(i / 9)] | col[i % 9] | box[bindex(i)])
      const n = pop(mask)
      if (!n) return
      if (n < fewest) { cell = i; options = mask; fewest = n; if (n === 1) break }
    }
    if (cell < 0) { count++; first ??= [...board]; return }
    const r = Math.floor(cell / 9), c = cell % 9, b = bindex(cell)
    const values = rng ? shuffle(bits(options), rng) : bits(options)
    for (const value of values) {
      const bit = 1 << (value - 1)
      board[cell] = value; row[r] |= bit; col[c] |= bit; box[b] |= bit
      visit()
      board[cell] = 0; row[r] ^= bit; col[c] ^= bit; box[b] ^= bit
      if (count >= limit) return
    }
  }
  visit()
  return { count, first }
}

export function generate(seed, target) {
  const rng = random(seed)
  const solution = search(Array(81).fill(0), 1, rng).first
  const givens = [...solution]
  // 180-degree clue symmetry; central clue can be retained or removed.
  const groups = shuffle(Array.from({ length: 41 }, (_, i) => i === 40 ? [i] : [i, 80 - i]), rng)
  let clues = 81
  for (const cells of groups) {
    if (clues - cells.length < target) continue
    cells.forEach(i => { givens[i] = 0 })
    if (search(givens, 2).count === 1) clues -= cells.length
    else cells.forEach(i => { givens[i] = solution[i] })
  }
  return { seed, clues, givens, solution }
}

export function grade(givens, maxTier = 4) {
  const board = [...givens]
  const masks = board.map((v, i) => v ? 0 : FULL & ~PEERS[i].reduce((mask, j) => board[j] ? mask | (1 << (board[j] - 1)) : mask, 0))
  const trace = []
  const place = (cell, value, technique, unit) => {
    trace.push({ technique, cell, value, ...(unit === undefined ? {} : { unit }) })
    board[cell] = value; masks[cell] = 0
    for (const peer of PEERS[cell]) masks[peer] &= ~(1 << (value - 1))
  }
  const eliminate = (cells, mask, technique, reason) => {
    const removed = cells.flatMap(cell => bits(masks[cell] & mask).map(value => ({ cell, value })))
    if (!removed.length) return false
    trace.push({ technique, ...reason, removed })
    for (const cell of cells) masks[cell] &= ~mask
    return true
  }
  while (board.includes(0)) {
    if (board.some((v, i) => !v && !masks[i])) throw Error('Contradictory logical elimination')
    const single = masks.findIndex((mask, i) => !board[i] && pop(mask) === 1)
    if (single >= 0) { place(single, bits(masks[single])[0], 'naked-single'); continue }
    let changed = false
    if (maxTier >= 2) {
      outer: for (let unit = 0; unit < 27; unit++) for (let value = 1; value <= 9; value++) {
        const cells = UNITS[unit].filter(i => !board[i] && (masks[i] & (1 << (value - 1))))
        if (cells.length === 1) { place(cells[0], value, 'hidden-single', unit); changed = true; break outer }
      }
      if (changed) continue
    }
    if (maxTier >= 3) {
      outer: for (let source = 0; source < 27; source++) for (let value = 1; value <= 9; value++) {
        const bit = 1 << (value - 1)
        const cells = UNITS[source].filter(i => !board[i] && (masks[i] & bit))
        if (cells.length < 2 || cells.length > 3) continue
        for (let target = 0; target < 27; target++) {
          if ((source < 18) === (target < 18) || !cells.every(i => UNITS[target].includes(i))) continue
          if (eliminate(UNITS[target].filter(i => !UNITS[source].includes(i)), bit, 'locked-candidate', { source, target, value })) { changed = true; break outer }
        }
      }
      if (changed) continue
    }
    if (maxTier >= 4) {
      outer: for (let unit = 0; unit < 27; unit++) {
        for (const cell of UNITS[unit]) {
          if (pop(masks[cell]) !== 2) continue
          const pair = UNITS[unit].filter(i => masks[i] === masks[cell])
          if (pair.length !== 2) continue
          if (eliminate(UNITS[unit].filter(i => !pair.includes(i)), masks[cell], 'naked-pair', { unit, pair, values: bits(masks[cell]) })) { changed = true; break outer }
        }
      }
      if (changed) continue
    }
    return { solved: false, board, trace }
  }
  const counts = {}
  for (const step of trace) counts[step.technique] = (counts[step.technique] ?? 0) + 1
  const tier = counts['naked-pair'] ? 4 : counts['locked-candidate'] ? 3 : counts['hidden-single'] ? 2 : 1
  return { solved: true, board, trace, counts, tier, score: (counts['hidden-single'] ?? 0) * 3 + (counts['locked-candidate'] ?? 0) * 8 + (counts['naked-pair'] ?? 0) * 12 + trace.length }
}

// This fingerprint is invariant under digit renaming, legal band/stack and
// row/column permutations, rotations/reflections and transposition. Reject ALL
// collisions (including possible false positives). Distinct retained values
// are a sufficient proof that no two accepted puzzles are equivalent under
// that standard symmetry group; this is not an exact canonical representation.
export function equivalenceFingerprint(board) {
  const rowCounts = UNITS.slice(0, 9).map(u => u.filter(i => board[i]).length)
  const colCounts = UNITS.slice(9, 18).map(u => u.filter(i => board[i]).length)
  const groups = counts => [0, 3, 6].map(i => counts.slice(i, i + 3).sort((a, b) => a - b).join(',')).sort().join(';')
  const orientation = [groups(rowCounts), groups(colCounts)].sort().join('|')
  const boxes = UNITS.slice(18).map(u => u.filter(i => board[i]).length).sort((a, b) => a - b)
  const digits = Array.from({ length: 9 }, (_, i) => board.filter(v => v === i + 1).length).sort((a, b) => a - b)
  return `${orientation}|${boxes.join(',')}|${digits.join(',')}`
}
