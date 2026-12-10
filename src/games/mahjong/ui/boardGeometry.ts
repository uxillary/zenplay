import { getMahjongTilePosition } from '../model/engine.ts'
import type { MahjongTile } from '../model/types.ts'

// Render the engine's footprint in one coordinate system. Keep removed slots in
// the bounds so matching/Undo never recentres the board beneath a pointer.
export const getMahjongBoardGeometry = (tiles: readonly MahjongTile[]) => {
  const positions = tiles.map(getMahjongTilePosition)
  const left = Math.min(...positions.map(p => p.x)) - .6
  const top = Math.min(...positions.map(p => p.y)) - .6
  const columns = Math.max(...positions.map(p => p.x)) + 1.6 - left
  const rows = Math.max(...positions.map(p => p.y)) + 1.6 - top
  return { left, top, columns, rows, ratio: columns / (rows * 1.3) }
}

export const getMahjongBoardWidth = (width: number, height: number, ratio: number, columns: number, enlarged: boolean) =>
  Math.max(enlarged ? columns * 54 : 0, Math.min(width, height * ratio, 1240))
