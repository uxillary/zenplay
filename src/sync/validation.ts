import type { SyncDocument } from './contracts.ts'
import { canonical } from './contracts.ts'
import { isGameplayEvent, parseProgression } from '../progression/model.ts'
import { isSolitaireState } from '../games/solitaire/model/persistence.ts'
import { isFreeCellState } from '../games/freecell/model.ts'
import { isNonogramState } from '../games/nonograms/model.ts'
import { isSudokuState } from '../games/sudoku/model/persistence.ts'
import { isPairsState } from '../games/pairs/model/persistence.ts'
import { isWordSearchState } from '../games/wordSearch/model/persistence.ts'
import { isFifteenState } from '../games/fifteen/model/persistence.ts'
import { isMahjongState } from '../games/mahjong/model/persistence.ts'
import { supportedChallenge } from '../daily/catalogue.ts'
import { generateDailyState } from '../daily/generation.ts'
import type { ChallengeDefinition } from '../progression/types.ts'
import { defaultSettings, parseSettings } from '../lib/settings.ts'
import { defaultAudio, parseAudioPreferences } from '../audio/preferences.ts'
import { gameCatalogue } from '../app/gameCatalogue.ts'

export const object = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v)
const count = (v: unknown) => Number.isSafeInteger(v) && (v as number) >= 0
const time = (v: unknown) => typeof v === 'string' && Number.isFinite(Date.parse(v))
const games = gameCatalogue.map(game => game.id as string)
const validators: Record<string, (v: unknown) => boolean> = {
  freecell: isFreeCellState,
  nonograms: isNonogramState,
  solitaire: v => object(v) && ['one', 'three'].includes(v.drawMode as string) && isSolitaireState(v.gameState),
  sudoku: isSudokuState, pairs: isPairsState, 'word-search': isWordSearchState, fifteen: isFifteenState, mahjong: isMahjongState,
}
function fail(): never { throw Error('This progress uses an unsupported or damaged format. Local play is safe; export it before retrying.') }
export const validateValue = (key: string, value: unknown): void => {
  if (value === null && /^(save|daily|equipment)\//.test(key)) return
  if (key.startsWith('save/') || key.startsWith('daily/')) {
    if (!object(value) || value.schemaVersion !== 1 || !validators[value.gameId as string]?.(value.state)
      || typeof value.sessionId !== 'string' || !value.sessionId || !time(value.createdAt) || !time(value.updatedAt)) fail()
    if (key.startsWith('save/') && key !== `save/${value.gameId}`) fail()
    if (key.startsWith('daily/')) {
      const definition = value.definition as ChallengeDefinition
      if (!object(definition) || key !== `daily/${definition.id}` || definition.gameId !== value.gameId || !supportedChallenge(definition)) fail()
      const expected = generateDailyState(definition) as unknown as Record<string, unknown>, state = value.state as Record<string, unknown>
      if (['puzzleId', 'difficulty', 'boardSize', 'cards'].some(field => field in expected && canonical(expected[field]) !== canonical(state[field]))) fail()
    }
  } else if (key === 'progress/base') {
    if (object(value) && value.continuity) fail()
    parseProgression(value)
  } else if (key === 'progress/events') {
    if (!object(value) || !Object.entries(value).every(([id, fact]) => object(fact) && isGameplayEvent(fact.event) && time(fact.at)
      && id === JSON.stringify([fact.event.gameId, fact.event.sessionId, fact.event.type]))) fail()
  } else if (key.startsWith('stats-base/')) {
    if (!object(value) || value.schemaVersion !== 1 || key !== `stats-base/${value.gameId}` || !games.includes(value.gameId as string)
      || !['gamesStarted', 'gamesCompleted', 'totalMoves'].every(field => count(value[field])) || !(value.bestMoves === null || count(value.bestMoves))
      || !(value.lastCompletedSessionId === null || typeof value.lastCompletedSessionId === 'string') || !object(value.completionBreakdown) || !Object.values(value.completionBreakdown).every(count) || value.continuity) fail()
  } else if (key.startsWith('stat/')) {
    if (!/^stat\/(solitaire|freecell|sudoku|pairs|word-search|noughts-crosses|fifteen|mahjong|flags|nonograms)\/(start|complete)\/.+/.test(key)
      || !object(value) || !(value.type === 'started' || value.type === 'completed' && count(value.moves) && (value.category === undefined || typeof value.category === 'string'))) fail()
  } else if (key.startsWith('favourite/')) {
    if (!games.includes(key.slice(10)) || typeof value !== 'boolean') fail()
  } else if (key.startsWith('setting/')) {
    const name = key.slice(8)
    if (!(name in defaultSettings) || typeof value !== typeof defaultSettings[name as keyof typeof defaultSettings]) fail()
    if (parseSettings(JSON.stringify({ [name]: value }))[name as keyof typeof defaultSettings] !== value) fail()
  } else if (key.startsWith('audio/')) {
    const name = key.slice(6)
    if (!(name in defaultAudio) || typeof value !== typeof defaultAudio[name as keyof typeof defaultAudio]) fail()
    if (parseAudioPreferences(JSON.stringify({ [name]: value }))[name as keyof typeof defaultAudio] !== value) fail()
  } else if (key.startsWith('equipment/')) {
    if (!object(value) || typeof value.rewardId !== 'string' || !time(value.equippedAt)) fail()
  } else if (key === 'mahjong') {
    if (!object(value) || !['traditional', 'contrast'].includes(value.pack as string) || !['jade', 'indigo', 'linen'].includes(value.surface as string)) fail()
  } else fail()
}
export function validateDocument(raw: unknown): asserts raw is SyncDocument {
  if (!object(raw) || raw.version !== 1 || !object(raw.values) || !object(raw.archive) || new TextEncoder().encode(canonical(raw)).length > 8_000_000) fail()
  for (const [key, value] of Object.entries(raw.values)) validateValue(key, value)
  for (const item of Object.values(raw.archive)) {
    if (!object(item) || typeof item.key !== 'string') fail()
    validateValue(item.key, item.value)
  }
}
