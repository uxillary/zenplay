import { isMahjongTileFree } from '../model/engine.ts'
import type { MahjongTile } from '../model/types.ts'
import { getMahjongAccessibleName } from './mahjongFaceData.ts'

export const getMahjongPairCountLabel = (count: number): string =>
  `${count} ${count === 1 ? 'pair' : 'pairs'} matched`

export const getMahjongAvailableMatchLabel = (count: number): string =>
  `${count} available ${count === 1 ? 'match' : 'matches'}`

export const getMahjongSelectionMessage = (tile: MahjongTile, tiles: readonly MahjongTile[]): string => {
  const partner = tiles.some(other => other.id !== tile.id && other.matchKey === tile.matchKey && isMahjongTileFree(other, tiles))
  const name = getMahjongAccessibleName(tile)
  if (!partner) return `${name} selected. No matching tile is free yet. Choose another tile, or Undo.`
  if (tile.family === 'flowers') return `${name} selected. Any other free flower makes a pair.`
  if (tile.family === 'seasons') return `${name} selected. Any other free season makes a pair.`
  return `${name} selected. Choose a matching free tile.`
}

export const getMahjongHintMessage = (tiles: readonly MahjongTile[]): string => {
  const names = tiles.map(getMahjongAccessibleName)
  return names[0] === names[1] ? `Hint: match the two highlighted ${names[0]} tiles.` : `Hint: ${names.join(' and ')} make a pair.`
}
