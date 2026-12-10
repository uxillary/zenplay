import assert from 'node:assert/strict'
import test from 'node:test'
import { createHash } from 'node:crypto'
import { ARCHIVE_START, availableDate, dailyDefinitions, dailyGames, shiftDate, supportedChallenge } from './catalogue.ts'
import { generateDailyState } from './generation.ts'
import { createChallengePort, resetChallengeSave } from './session.ts'
import type { ChallengeDatabase } from '../persistence/database.ts'
import { emptyProgression, applyGameplayEvent, parseProgression } from '../progression/model.ts'
import type { ChallengeDefinition, GameResult, GameplayEvent } from '../progression/types.ts'
import { resolveAppNavigation, appPathForNavigation } from '../app/navigation.ts'
import { isPairsState } from '../games/pairs/model/persistence.ts'
import { isFifteenState } from '../games/fifteen/model/persistence.ts'
import { isSudokuState } from '../games/sudoku/model/persistence.ts'
import { isWordSearchState } from '../games/wordSearch/model/persistence.ts'
import { findSudokuPuzzle } from '../games/sudoku/model/puzzles.ts'
import { countSolutions } from '../games/sudoku/model/rules.ts'
import { findWordSearchPuzzle, validateWordSearchPuzzle } from '../games/wordSearch/model/puzzles.ts'

const now = '2026-12-14T23:59:59Z'
const completion = (definition: ChallengeDefinition, sessionId: string): GameplayEvent => {
  const result: GameResult = definition.gameId === 'sudoku' ? { gameId: 'sudoku', outcome: 'solved', puzzleId: definition.contentId, difficulty: definition.difficulty as 'easy' }
    : definition.gameId === 'pairs' ? { gameId: 'pairs', outcome: 'won', boardSize: definition.difficulty as 'easy', turns: 20 }
      : definition.gameId === 'fifteen' ? { gameId: 'fifteen', outcome: 'solved', moves: 30 }
        : { gameId: 'word-search', outcome: 'solved', puzzleId: definition.contentId, theme: 'Animals', wordsFound: 6 }
  return { type: 'game-completed', ...result, challenge: definition, sessionId }
}

class MemoryChallenges implements ChallengeDatabase {
  values = new Map<string, unknown>()
  async get(id: string) { return structuredClone(this.values.get(id)) }
  async put(id: string, value: unknown) { this.values.set(id, structuredClone(value)) }
  async remove(id: string) { this.values.delete(id) }
  async clear() { this.values.clear() }
}

test('three distinct daily games rotate deterministically, with no pre-archive/future UI availability', () => {
  const seen = new Set<string>()
  for (let index = 0; index < 60; index++) {
    const date = shiftDate(ARCHIVE_START, index)
    const definitions = dailyDefinitions(date)
    assert.equal(definitions.length, 3)
    assert.equal(new Set(definitions.map(item => item.gameId)).size, 3)
    assert.deepEqual(definitions, dailyDefinitions(date))
    for (const definition of definitions) { assert.equal(supportedChallenge(definition), true); seen.add(definition.gameId) }
  }
  assert.deepEqual([...seen].sort(), [...dailyGames].sort())
  assert.deepEqual(dailyDefinitions('2026-12-09'), [])
  assert.deepEqual(dailyDefinitions('2026-02-31'), [])
  assert.equal(availableDate('2026-12-15', '2026-12-14'), false)
  assert.equal(availableDate('2026-12-09', '2026-12-14'), false)
})

test('generator versions and configuration cannot silently fall back to different content', () => {
  const definition = dailyDefinitions(ARCHIVE_START)[0]
  assert.deepEqual(dailyDefinitions(ARCHIVE_START, '99'), [])
  for (const changed of [{ ...definition, seed: definition.seed + 1 }, { ...definition, generatorVersion: 'v99' }, { ...definition, difficulty: 'invented' }]) {
    assert.equal(supportedChallenge(changed), false)
    assert.throws(() => generateDailyState(changed), /unavailable/)
  }
})

test('valid engine states repeat exactly across serialisation; Sudoku stays unique and Word Search stays valid', () => {
  for (let index = 0; index < 24; index++) for (const definition of dailyDefinitions(shiftDate(ARCHIVE_START, index))) {
    const first = generateDailyState(definition)
    const second = generateDailyState(JSON.parse(JSON.stringify(definition)))
    assert.deepEqual(first, second)
    if (definition.gameId === 'sudoku') {
      assert.equal(isSudokuState(first), true)
      assert.equal(countSolutions(findSudokuPuzzle(definition.contentId)!.givens, 2), 1)
    } else if (definition.gameId === 'word-search') {
      assert.equal(isWordSearchState(first), true)
      assert.equal(validateWordSearchPuzzle(findWordSearchPuzzle(definition.contentId)), true)
    } else if (definition.gameId === 'pairs') assert.equal(isPairsState(first), true)
    else assert.equal(isFifteenState(first), true)
  }
})

test('a frozen catalogue fingerprint detects accidental content or engine changes under V1', () => {
  const states = Array.from({ length: 8 }, (_, index) => dailyDefinitions(shiftDate(ARCHIVE_START, index)).map(definition => ({ definition, state: generateDailyState(definition) })))
  const fingerprint = createHash('sha256').update(JSON.stringify(states)).digest('hex')
  assert.equal(fingerprint, 'b4cd682a8e518679ad255e9f7b3fe827c50e7da16c75ef525ab3e91e96f9e930')
})

test('challenge saves resume exactly, remain separate by identity, and do not touch an ordinary store', async () => {
  const database = new MemoryChallenges()
  const definition = dailyDefinitions(ARCHIVE_START).find(item => item.gameId === 'pairs')!
  const initial = () => generateDailyState(definition) as ReturnType<typeof import('../games/pairs/model/engine.ts').createPairsState>
  const port = createChallengePort(definition, initial, isPairsState, database)
  const state = initial(); state.revealedCardIds = [state.cards[0].id]
  assert.equal(await port.save(state, { sessionId: 'a', createdAt: now }), true)
  const restored = createChallengePort(definition, initial, isPairsState, database)
  const loaded = await restored.load()
  assert.equal(loaded.status, 'loaded')
  if (loaded.status === 'loaded') { assert.equal(loaded.save.sessionId, 'a'); assert.deepEqual(loaded.save.state, state) }
  assert.equal(database.values.size, 1)
  const other = dailyDefinitions(shiftDate(ARCHIVE_START, 1)).find(item => item.gameId === 'pairs')!
  assert.notEqual(other.id, definition.id)
  assert.equal(await database.get(other.id), undefined)
  assert.equal(await resetChallengeSave(other.id, database), true)
  assert.notEqual(await database.get(definition.id), undefined)
})

test('unknown save versions, mismatched content and wrong card order are retained and rejected', async () => {
  const definition = dailyDefinitions(ARCHIVE_START).find(item => item.gameId === 'pairs')!
  const database = new MemoryChallenges()
  const initial = () => generateDailyState(definition) as ReturnType<typeof import('../games/pairs/model/engine.ts').createPairsState>
  const port = createChallengePort(definition, initial, isPairsState, database)
  await port.save(initial(), { sessionId: 'a', createdAt: now })
  const original = await database.get(definition.id) as Record<string, unknown>
  const future = { ...original, schemaVersion: 99 }
  database.values.set(definition.id, future)
  await assert.rejects(port.load(), /unsupported version/)
  assert.equal(await port.save(initial(), { sessionId: 'new', createdAt: now }), false)
  assert.deepEqual(database.values.get(definition.id), future)
  const wrong = initial(); [wrong.cards[0], wrong.cards[1]] = [wrong.cards[1], wrong.cards[0]]
  database.values.set(definition.id, { ...original, state: wrong })
  await assert.rejects(port.load(), /card order/)
})

test('V1 progression migrates without losing receipts, timestamps, achievements or entitlements', () => {
  let record = emptyProgression('existing-player', now)
  record = applyGameplayEvent(record, { type: 'game-completed', gameId: 'fifteen', outcome: 'solved', sessionId: 'old', moves: 40 }, now).record
  const old: Record<string, unknown> = { ...record, schemaVersion: 1 }
  delete old.tables
  const migrated = parseProgression(old)
  assert.equal(migrated.schemaVersion, 3)
  assert.deepEqual(migrated.receipts, record.receipts)
  assert.deepEqual(migrated.achievements, record.achievements)
  assert.deepEqual(migrated.entitlements, record.entitlements)
  assert.deepEqual(migrated.tables, {})
})

test('midnight, repeated callbacks and unlimited replays retain one challenge/table credit', () => {
  let record = emptyProgression('player', now)
  const definitions = dailyDefinitions('2026-12-14')
  definitions.forEach((definition, index) => { record = applyGameplayEvent(record, completion(definition, `a-${index}`), '2026-12-15T00:01:00Z').record })
  assert.equal(Object.keys(record.tables).length, 1)
  assert.equal(record.tables['2026-12-14'].completedAt, '2026-12-15T00:01:00Z')
  const firstTimestamp = record.challenges[definitions[0].id].completedAt
  record = applyGameplayEvent(record, completion(definitions[0], 'a-0'), now).record
  record = applyGameplayEvent(record, completion(definitions[0], 'replay'), now).record
  assert.equal(record.challenges[definitions[0].id].attemptsCompleted, 2)
  assert.equal(record.challenges[definitions[0].id].completedAt, firstTimestamp)
  assert.equal(record.games[definitions[0].gameId]?.completed, 1, 'a replay does not duplicate ordinary achievement completion credit')
  assert.equal(record.history.filter(item => item.type === 'daily-table-completed').length, 1)
  assert.equal(record.achievements['daily-first'].progress, 1)
  assert.equal(record.achievements['daily-table-first'].progress, 1)
  assert.equal(record.achievements['daily-table-ten'].progress, 1)
})

test('ten tables are cumulative, with no consecutive-day requirement or new cosmetic rewards', () => {
  let record = emptyProgression('player', now)
  for (let day = 0; day < 10; day++) for (const definition of dailyDefinitions(shiftDate(ARCHIVE_START, day * 3))) {
    record = applyGameplayEvent(record, completion(definition, definition.id), now).record
  }
  assert.equal(record.achievements['daily-table-ten'].progress, 10)
  assert.equal(record.achievements['daily-table-ten'].unlockedAt, now)
  assert.deepEqual(Object.keys(record.entitlements), ['first-finish-mark'], 'only the existing ZP07A reward remains')
  assert.equal(record.bests['fifteen/moves'], undefined, 'daily replays do not replace ordinary bests')
})

test('daily query navigation is explicit, reloadable and keeps the personal route separate', () => {
  const navigation = resolveAppNavigation('/daily/', null, new Set(), '?date=2026-12-14&game=sudoku&v=1')
  assert.deepEqual(navigation, { screen: 'daily', gameId: null, dailyDate: '2026-12-14', dailyGame: 'sudoku', dailyVersion: '1' })
  assert.equal(appPathForNavigation(navigation), '/daily/?date=2026-12-14&game=sudoku&v=1')
  assert.deepEqual(resolveAppNavigation('/games/sudoku/', null, new Set(), '?date=2026-12-14&game=sudoku&v=1'), { screen: 'game', gameId: 'sudoku' })
})
