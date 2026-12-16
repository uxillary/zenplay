import assert from 'node:assert/strict'
import test from 'node:test'
import { emptyGamesRoom, GAMES_ROOM_KEY, loadGamesRoom, saveGamesRoom, toggleFavourite, visitGame } from './gamesRoom.ts'

test('library preferences survive reload without overwriting existing profile or settings', () => {
  const data = new Map([['zenplay-local-profile', 'existing-profile'], ['zenplay-settings', 'existing-settings']])
  const storage = { getItem: (key: string) => data.get(key) ?? null, setItem: (key: string, value: string) => { data.set(key, value) }, removeItem: (key: string) => { data.delete(key) } }
  let room = toggleFavourite(emptyGamesRoom(), 'flags')
  room = visitGame(visitGame(visitGame(room, 'solitaire'), 'flags'), 'solitaire')
  assert.equal(saveGamesRoom(room, storage), true)
  const restored = loadGamesRoom(storage)
  assert.deepEqual(restored.favourites, ['flags'])
  assert.deepEqual(restored.recent, ['solitaire', 'flags'])
  assert.equal(data.get('zenplay-local-profile'), 'existing-profile')
  assert.equal(data.get('zenplay-settings'), 'existing-settings')
  assert.deepEqual(toggleFavourite(restored, 'flags').favourites, [])
  storage.setItem(GAMES_ROOM_KEY, JSON.stringify({ version: 1, favourites: ['flags', 'unknown', 'flags', null], recent: ['sudoku', 'unknown'] }))
  assert.deepEqual(loadGamesRoom(storage), { version: 1, favourites: ['flags'], recent: ['sudoku'] })
})

test('corrupt, future-version and blocked storage leave a playable empty library', () => {
  for (const value of ['{', 'null', '[]', '{"version":2,"favourites":["flags"]}']) {
    assert.deepEqual(loadGamesRoom({ getItem: () => value, setItem() {}, removeItem() {} }), emptyGamesRoom())
  }
  const blocked = { getItem(): string { throw Error('blocked') }, setItem() { throw Error('quota') }, removeItem() {} }
  assert.deepEqual(loadGamesRoom(blocked), emptyGamesRoom())
  assert.equal(saveGamesRoom(emptyGamesRoom(), blocked), false)
  assert.equal(saveGamesRoom(emptyGamesRoom(), null), false)
})
