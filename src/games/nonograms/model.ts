export type Mark = 0 | 1 | 2 // unknown, filled, marked empty
export type NonogramPuzzle = { id: string; name: string; size: 5 | 10; solution: readonly number[]; rows: number[][]; columns: number[][] }
export type NonogramState = { puzzleId: string; cells: Mark[]; moves: number; hintsUsed: number; history: { cells: Mark[]; moves: number }[] }

export const lineClues = (line: readonly number[]): number[] => {
  const result: number[] = []; let run = 0
  for (const value of [...line, 0]) { if (value === 1) run++; else if (run) { result.push(run); run = 0 } }
  return result.length ? result : [0]
}
const patterns = new Map<string, number[]>()
export const linePatterns = (length: number, clues: readonly number[]): readonly number[] => {
  const key = `${length}:${clues.join(',')}`
  if (!patterns.has(key)) patterns.set(key, Array.from({ length: 2 ** length }, (_, mask) => mask).filter(mask => lineClues(Array.from({ length }, (_, index) => mask >> index & 1)).join(',') === clues.join(',')))
  return patterns.get(key)!
}
export const fitsLine = (line: readonly Mark[], clues: readonly number[]): readonly number[] => linePatterns(line.length, clues).filter(mask => line.every((value, index) => value === 0 || (mask >> index & 1) === (value === 1 ? 1 : 0)))

const picture = (id: string, name: string, lines: readonly string[]): NonogramPuzzle => {
  const size = lines.length as 5 | 10
  if (![5, 10].includes(size) || lines.some(line => line.length !== size || /[^.#]/.test(line))) throw Error(`Invalid Nonogram ${id}`)
  const solution = lines.flatMap(line => [...line].map(value => value === '#' ? 1 : 0))
  return { id, name, size, solution, rows: lines.map((_, row) => lineClues(solution.slice(row * size, (row + 1) * size))), columns: lines.map((_, column) => lineClues(lines.map((_, row) => solution[row * size + column]))) }
}
// Frozen picture IDs and solutions. Names are revealed only after a first finish.
export const NONOGRAM_PUZZLES: readonly NonogramPuzzle[] = [
  picture('small-heart-1', 'Little heart', ['.#.#.', '#####', '#####', '.###.', '..#..']),
  picture('small-house-1', 'Cottage', ['..#..', '.###.', '#####', '##.##', '##.##']),
  picture('small-boat-1', 'Little boat', ['..#..', '..##.', '..#..', '#####', '.###.']),
  picture('small-diamond-1', 'Diamond', ['..#..', '.###.', '#####', '.###.', '..#..']),
  picture('small-mug-1', 'Teacup', ['####.', '#..##', '#..##', '####.', '.....']),
  picture('small-wings-1', 'Butterfly', ['#...#', '##.##', '#####', '##.##', '#...#']),
  picture('large-lantern-1', 'Lantern', ['....##....', '...####...', '..######..', '..#....#..', '..#.##.#..', '..#.##.#..', '..#....#..', '..######..', '...####...', '....##....']),
  picture('large-boat-1', 'Sailboat', ['....#.....', '....##....', '....###...', '....####..', '....#####.', '....#.....', '##########', '.########.', '..######..', '..........']),
  picture('large-tree-1', 'Oak tree', ['...####...', '..######..', '.########.', '##########', '.########.', '..######..', '...####...', '....##....', '....##....', '..######..']),
  picture('large-lighthouse-1', 'Lighthouse', ['....##....', '...####...', '....##....', '....##....', '...####...', '...####...', '..######..', '..######..', '.########.', '##########']),
]
export const findNonogramPuzzle = (id: string) => NONOGRAM_PUZZLES.find(puzzle => puzzle.id === id)
export const createNonogramState = (puzzleId = NONOGRAM_PUZZLES[0].id): NonogramState => {
  const puzzle = findNonogramPuzzle(puzzleId)
  if (!puzzle) throw Error('Unknown Nonogram picture')
  return { puzzleId, cells: Array<Mark>(puzzle.size ** 2).fill(0), moves: 0, hintsUsed: 0, history: [] }
}
export const isNonogramSolved = (state: NonogramState): boolean => {
  const puzzle = findNonogramPuzzle(state.puzzleId)
  return !!puzzle && state.cells.length === puzzle.solution.length && state.cells.every((value, index) => (value === 1) === (puzzle.solution[index] === 1))
}
export const markNonogramCell = (state: NonogramState, index: number, mark: Mark): NonogramState => {
  if (!Number.isInteger(index) || index < 0 || index >= state.cells.length || ![0, 1, 2].includes(mark) || state.cells[index] === mark) return state
  const cells = [...state.cells]; cells[index] = mark
  return { ...state, cells, moves: state.moves + 1, history: [...state.history.slice(-99), { cells: [...state.cells], moves: state.moves }] }
}
export const undoNonogram = (state: NonogramState): NonogramState => {
  const previous = state.history.at(-1)
  return previous ? { ...state, cells: [...previous.cells], moves: previous.moves, history: state.history.slice(0, -1) } : state
}
export const hintNonogram = (state: NonogramState): { state: NonogramState; index: number | null } => {
  if (isNonogramSolved(state)) return { state, index: null }
  const puzzle = findNonogramPuzzle(state.puzzleId)!
  const index = state.cells.findIndex((value, i) => value === 0 || (value === 1) !== (puzzle.solution[i] === 1))
  const next = markNonogramCell(state, index, puzzle.solution[index] ? 1 : 2)
  return { state: { ...next, hintsUsed: state.hintsUsed + 1 }, index }
}
export const nonogramLineStates = (state: NonogramState) => {
  const puzzle = findNonogramPuzzle(state.puzzleId)!
  const status = (line: Mark[], clues: number[]) => ({ complete: lineClues(line).join(',') === clues.join(','), conflict: fitsLine(line, clues).length === 0 })
  return { rows: puzzle.rows.map((clues, row) => status(state.cells.slice(row * puzzle.size, (row + 1) * puzzle.size), clues)), columns: puzzle.columns.map((clues, column) => status(Array.from({ length: puzzle.size }, (_, row) => state.cells[row * puzzle.size + column]), clues)) }
}
export const isNonogramState = (value: unknown): value is NonogramState => {
  if (!value || typeof value !== 'object') return false
  const state = value as NonogramState, puzzle = findNonogramPuzzle(state.puzzleId)
  const count = (value: unknown) => Number.isSafeInteger(value) && (value as number) >= 0
  const cells = (value: unknown): value is Mark[] => Array.isArray(value) && value.length === puzzle!.size ** 2 && value.every(mark => mark === 0 || mark === 1 || mark === 2)
  return !!puzzle && cells(state.cells) && count(state.moves) && count(state.hintsUsed) && Array.isArray(state.history) && state.history.length <= 100 && state.history.every(item => !!item && cells(item.cells) && count(item.moves))
}

// A line-only solver validates that bundled pictures need no guesses or hidden answer.
export const deduceNonogram = (puzzle: NonogramPuzzle, initial: readonly Mark[] = Array<Mark>(puzzle.size ** 2).fill(0)): Mark[] | null => {
  const cells = [...initial]; let changed = true
  while (changed) {
    changed = false
    for (const axis of ['row', 'column'] as const) for (let line = 0; line < puzzle.size; line++) {
      const indices = Array.from({ length: puzzle.size }, (_, offset) => axis === 'row' ? line * puzzle.size + offset : offset * puzzle.size + line)
      const options = fitsLine(indices.map(index => cells[index]), (axis === 'row' ? puzzle.rows : puzzle.columns)[line])
      if (!options.length) return null
      indices.forEach((index, offset) => {
        if (cells[index] !== 0) return
        const filled = options.every(mask => (mask >> offset & 1) === 1), empty = options.every(mask => (mask >> offset & 1) === 0)
        if (filled || empty) { cells[index] = filled ? 1 : 2; changed = true }
      })
    }
  }
  return cells
}
