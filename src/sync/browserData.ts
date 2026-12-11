import { readLocalSnapshot, replaceLocalSnapshot, type LocalSnapshot } from '../persistence/database.ts'
import { waitForAllGameWrites } from '../persistence/pendingWrites.ts'
import { canonical, emptyDocument, type SyncDocument, type Values } from './contracts.ts'
import { loadGamesRoom } from '../lib/gamesRoom.ts'
import { loadSettings, defaultSettings, parseSettings, serializeSettings } from '../lib/settings.ts'
import { AUDIO_KEY, parseAudioPreferences } from '../audio/preferences.ts'
import { parseProgression } from '../progression/model.ts'
import { replayProgress } from './merge.ts'
import type { GameSave, GameStatistics } from '../persistence/types.ts'
import { validateDocument } from './validation.ts'
import { rewardSlots } from '../rewards/catalogue.ts'
import { gameCatalogue } from '../app/gameCatalogue.ts'

const storageKeys = ['zenplay-settings', AUDIO_KEY, 'zenplay-games-room', 'zenplay-mahjong-appearance']
export type Capture = { snapshot: LocalSnapshot; storage: Record<string, string | null>; document: SyncDocument }
export const captureLocal = async (): Promise<Capture> => {
  await waitForAllGameWrites()
  const snapshot = await readLocalSnapshot(), document = emptyDocument(), values = document.values
  for (const save of snapshot.gameSaves as GameSave[]) values[`save/${save.gameId}`] = save
  for (const [id, save] of Object.entries(snapshot.challengeSaves)) values[`daily/${id}`] = save
  if (snapshot.progression) {
    const record = parseProgression(snapshot.progression)
    const base = structuredClone(record.continuity?.base ?? record); delete base.continuity
    values['progress/base'] = base; values['progress/events'] = record.continuity?.events ?? {}
    for (const slot of rewardSlots) values[`equipment/${slot}`] = record.equipment[slot] ?? null
  }
  for (const stat of snapshot.statistics as GameStatistics[]) {
    const base: GameStatistics = { ...(stat.continuity?.base ?? stat) }; delete base.continuity
    values[`stats-base/${stat.gameId}`] = base
    for (const [id, event] of Object.entries(stat.continuity?.events ?? {})) values[`stat/${stat.gameId}/${id}`] = event
  }
  const room = loadGamesRoom()
  for (const game of gameCatalogue) values[`favourite/${game.id}`] = room.favourites.includes(game.id)
  const deviceKeys = ['uiScale', 'gamePieceScale', 'highContrast', 'reducedMotion', 'simpleMode', 'handedness']
  for (const [key, value] of Object.entries(loadSettings())) if (!deviceKeys.includes(key)) values[`setting/${key}`] = value
  for (const [key, value] of Object.entries(parseAudioPreferences(localStorage.getItem(AUDIO_KEY)))) values[`audio/${key}`] = value
  if (localStorage.getItem('zenplay-mahjong-appearance')) values.mahjong = JSON.parse(localStorage.getItem('zenplay-mahjong-appearance')!)
  validateDocument(document)
  return { snapshot, document, storage: Object.fromEntries(storageKeys.map(key => [key, localStorage.getItem(key)])) }
}
export const materialize = (values: Values): LocalSnapshot => {
  const snapshot: LocalSnapshot = { gameSaves: [], statistics: [], progression: undefined, challengeSaves: {} }
  for (const [key, value] of Object.entries(values)) {
    if (key.startsWith('save/') && value) snapshot.gameSaves.push(value)
    if (key.startsWith('daily/') && value) snapshot.challengeSaves[key.slice(6)] = value
    if (key.startsWith('stats-base/') && value) {
      const base = value as GameStatistics, stat = structuredClone(base), events: NonNullable<GameStatistics['continuity']>['events'] = {}
      const prefix = `stat/${base.gameId}/`
      for (const [eventKey, fact] of Object.entries(values).sort(([a], [b]) => a.localeCompare(b))) {
        if (!eventKey.startsWith(prefix) || !fact) continue
        const event = fact as typeof events[string]; events[eventKey.slice(prefix.length)] = event
        if (event.type === 'started') stat.gamesStarted++
        else {
          stat.gamesCompleted++; stat.totalMoves += event.moves
          stat.bestMoves = stat.bestMoves === null ? event.moves : Math.min(stat.bestMoves, event.moves)
          stat.lastCompletedSessionId = eventKey.slice(prefix.length + 9)
          if (event.category) stat.completionBreakdown[event.category] = (stat.completionBreakdown[event.category] ?? 0) + 1
        }
      }
      stat.continuity = { base, events }; snapshot.statistics.push(stat)
    }
  }
  if (values['progress/base']) {
    const ledger = { base: parseProgression(values['progress/base']), events: (values['progress/events'] ?? {}) as NonNullable<ReturnType<typeof parseProgression>['continuity']>['events'] }
    const record = replayProgress(ledger)
    record.continuity = ledger
    record.equipment = {}
    for (const slot of rewardSlots) {
      const equipment = values[`equipment/${slot}`] as typeof record.equipment[typeof slot]
      if (equipment && record.entitlements[equipment.rewardId]) record.equipment[slot] = equipment
    }
    snapshot.progression = record
  }
  return snapshot
}
export const applyLocal = async (captured: Capture, document: SyncDocument, switchOwner?: string) => {
  validateDocument(document)
  if (!storageKeys.every(key => localStorage.getItem(key) === captured.storage[key])) throw Error('Preferences changed. Retry to keep your latest choices.')
  const settings = Object.fromEntries(Object.entries(document.values).filter(([key]) => key.startsWith('setting/')).map(([key, value]) => [key.slice(8), value]))
  const audio = Object.fromEntries(Object.entries(document.values).filter(([key]) => key.startsWith('audio/')).map(([key, value]) => [key.slice(6), value]))
  // Check Web Storage is writable BEFORE committing IndexedDB.
  localStorage.setItem('zenplay-continuity-storage-check', '1'); localStorage.removeItem('zenplay-continuity-storage-check')
  await replaceLocalSnapshot(captured.snapshot, materialize(document.values), switchOwner)
  const previousRoom = loadGamesRoom()
  const room = { ...previousRoom, favourites: gameCatalogue.filter(game => document.values[`favourite/${game.id}`] === true).map(game => game.id), ...(switchOwner ? { recent: [] } : {}) }
  // Accessibility controls remain device-local; only appearance/game preferences travel.
  const localSettings = loadSettings()
  const deviceKeys = ['uiScale', 'gamePieceScale', 'highContrast', 'reducedMotion', 'simpleMode', 'handedness'] as const
  for (const key of deviceKeys) settings[key] = localSettings[key]
  localStorage.setItem('zenplay-settings', serializeSettings(parseSettings(JSON.stringify({ ...defaultSettings, ...settings }))))
  localStorage.setItem(AUDIO_KEY, JSON.stringify(parseAudioPreferences(JSON.stringify(audio))))
  localStorage.setItem('zenplay-games-room', JSON.stringify(room))
  if (document.values.mahjong) localStorage.setItem('zenplay-mahjong-appearance', JSON.stringify(document.values.mahjong))
  else if (switchOwner) localStorage.removeItem('zenplay-mahjong-appearance')
  window.dispatchEvent(new Event('zenplay-continuity-applied'))
}
export const withRemovalMarkers = (document: SyncDocument, base: SyncDocument): SyncDocument => {
  const result = structuredClone(document)
  for (const key of Object.keys(base.values)) if (!(key in result.values) && (key.startsWith('save/') || key.startsWith('daily/') || key.startsWith('equipment/'))) result.values[key] = null
  return result
}
export const snapshotMatches = (a: Capture, b: Capture) => canonical(a.document) === canonical(b.document)
