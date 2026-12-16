import type { MahjongTile } from '../model/types.ts'

// UI-only descriptors. Face IDs, matching and saves belong to the engine.
export const mahjongTilePacks = [
  { id: 'traditional', label: 'Classic ivory', description: 'Traditional colours on warm ivory', renderer: 'vector', viewBox: '0 0 100 120' },
  { id: 'contrast', label: 'Clear ivory', description: 'Brighter faces, stronger ink and edges', renderer: 'vector', viewBox: '0 0 100 120' },
] as const
export const mahjongSurfaces = [
  { id: 'jade', label: 'Jade felt', colour: '#205c4d' },
  { id: 'indigo', label: 'Midnight cloth', colour: '#253e59' },
  { id: 'linen', label: 'Warm linen', colour: '#cfc3a6' },
] as const
export type MahjongAppearance = { pack: typeof mahjongTilePacks[number]['id']; surface: typeof mahjongSurfaces[number]['id'] }
export const defaultMahjongAppearance: MahjongAppearance = { pack: 'traditional', surface: 'jade' }
export const mahjongFaceKey = (tile: Pick<MahjongTile, 'family' | 'value'>) => `${tile.family}-${tile.value}`
export const loadMahjongAppearance = (): MahjongAppearance => {
  try {
    const value = JSON.parse(localStorage.getItem('zenplay-mahjong-appearance') ?? '{}')
    return {
      pack: mahjongTilePacks.some(pack => pack.id === value?.pack) ? value.pack : 'traditional',
      surface: mahjongSurfaces.some(surface => surface.id === value?.surface) ? value.surface : 'jade',
    }
  } catch { return { ...defaultMahjongAppearance } }
}
