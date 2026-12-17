import { fitsLine, type Mark } from '../games/nonograms/model.ts'
import type { MahjongTile } from '../games/mahjong/model/types.ts'

// Deliberately bounded to ZenPlay's line sizes: at most 1,024 arrangements.
export const analysePracticeLine = (length: number, text: string, marks: readonly Mark[]) => {
  const invalid = (error: string) => ({ error, patterns: [] as readonly number[], certain: [] as Mark[] })
  if (![5, 10].includes(length) || marks.length !== length || marks.some(mark => ![0, 1, 2].includes(mark))) return invalid('Choose a 5- or 10-square line.')
  if (!/^\s*\d+(?:[\s,]+\d+)*\s*$/.test(text)) return invalid('Enter clue numbers separated by spaces or commas, such as 2 1.')
  const clues = text.trim().split(/[\s,]+/).map(Number)
  if (clues.some(value => !Number.isSafeInteger(value) || value > length) || (clues.includes(0) && clues.length !== 1)) return invalid('Use positive clues, or 0 alone for an entirely empty line.')
  if (clues.reduce((sum, value) => sum + value, 0) + clues.length - 1 > length) return invalid('These clues and their separating gaps do not fit this line.')
  const patterns = fitsLine(marks, clues)
  const certain = Array.from({ length }, (_, index): Mark => patterns.length && patterns.every(mask => (mask >> index & 1) === 1) ? 1 : patterns.length && patterns.every(mask => (mask >> index & 1) === 0) ? 2 : 0)
  return { error: null, patterns, certain }
}

export const practiceMahjongTiles = (left: boolean, right: boolean, above: boolean): MahjongTile[] => [
  { id: 'target', x: 1, y: 0, z: 0, family: 'dots', value: 3, matchKey: 'dots:3', removed: false },
  ...(left ? [{ id: 'left', x: 0, y: 0, z: 0, family: 'dots', value: 1, matchKey: 'dots:1', removed: false } as MahjongTile] : []),
  ...(right ? [{ id: 'right', x: 2, y: 0, z: 0, family: 'dots', value: 2, matchKey: 'dots:2', removed: false } as MahjongTile] : []),
  ...(above ? [{ id: 'above', x: 1, y: 0, z: 1, family: 'winds', value: 'east', matchKey: 'winds:east', removed: false } as MahjongTile] : []),
]
