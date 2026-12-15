import { isFifteenSolvable } from '../games/fifteen/model/engine.ts'

export const checkFifteenInput = (input: string) => {
  const parts = input.trim().split(/[\s,;]+/)
  if (parts.length !== 16 || parts.some(part => !/^(?:[0-9]|1[0-5])$/.test(part))) return null
  const values = parts.map(Number)
  if (new Set(values).size !== 16) return null
  const tiles = values.map(value => value === 0 ? null : value)
  const numbers = values.filter(value => value !== 0)
  const inversions = numbers.reduce((sum, value, index) => sum + numbers.slice(index + 1).filter(next => next < value).length, 0)
  return { tiles, inversions, gapRow: 4 - Math.floor(values.indexOf(0) / 4), solvable: isFifteenSolvable(tiles) }
}
