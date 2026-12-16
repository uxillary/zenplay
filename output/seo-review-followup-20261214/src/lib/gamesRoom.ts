import { gameCatalogue, type GameId } from '../app/gameCatalogue.ts'
import type { ProfileStorage } from './localProfile.ts'

// Library preferences only. Saves and statistics remain in zenplay-local.
export const GAMES_ROOM_KEY = 'zenplay-games-room'
export type GamesRoom = { version: 1; favourites: GameId[]; recent: GameId[] }
export const emptyGamesRoom = (): GamesRoom => ({ version: 1, favourites: [], recent: [] })
const knownIds = new Set<string>(gameCatalogue.map(game => game.id))
const validIds = (value: unknown): GameId[] => Array.isArray(value)
  ? [...new Set(value.filter((id): id is GameId => typeof id === 'string' && knownIds.has(id)))].slice(0, 8) : []

export const browserRoomStorage = (): ProfileStorage | null => {
  try { return typeof localStorage === 'undefined' ? null : localStorage } catch { return null }
}

export const loadGamesRoom = (storage = browserRoomStorage()): GamesRoom => {
  try {
    const raw: unknown = JSON.parse(storage?.getItem(GAMES_ROOM_KEY) ?? 'null')
    if (!raw || typeof raw !== 'object' || !('version' in raw) || raw.version !== 1) return emptyGamesRoom()
    const value = raw as Record<string, unknown>
    return { version: 1, favourites: validIds(value.favourites), recent: validIds(value.recent) }
  } catch { return emptyGamesRoom() }
}

export const saveGamesRoom = (room: GamesRoom, storage = browserRoomStorage()): boolean => {
  try {
    if (!storage) return false
    storage.setItem(GAMES_ROOM_KEY, JSON.stringify(room))
    return true
  } catch { return false }
}

export const visitGame = (room: GamesRoom, id: GameId): GamesRoom => ({ ...room, recent: [id, ...room.recent.filter(game => game !== id)].slice(0, 8) })
export const toggleFavourite = (room: GamesRoom, id: GameId): GamesRoom => ({ ...room,
  favourites: room.favourites.includes(id) ? room.favourites.filter(game => game !== id) : [...room.favourites, id],
})
