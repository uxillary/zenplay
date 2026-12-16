import assert from 'node:assert/strict'
import test from 'node:test'
import type { ProgressionDatabase } from '../persistence/database.ts'
import { achievements, cosmeticRewards } from './catalogue.ts'
import { challengeDate, challengeId, isChallengeDefinition, seededRandom } from './challenges.ts'
import { applyGameplayEvent, emptyProgression, isGameplayEvent, parseProgression } from './model.ts'
import { readProgression, recordGameplayEvent, resetProgression } from './service.ts'
import type { ChallengeDefinition, GameplayEvent, GameResult } from './types.ts'
import { createPairsState } from '../games/pairs/model/engine.ts'
import { createMahjongState } from '../games/mahjong/model/engine.ts'
import { createShuffledFifteenState } from '../games/fifteen/model/engine.ts'
import { createFlagsGameState } from '../games/flags/model/engine.ts'
import { SUDOKU_PUZZLES } from '../games/sudoku/model/puzzles.ts'
import { createSudokuState } from '../games/sudoku/model/engine.ts'

const now = '2026-12-10T11:30:00.000Z'
const later = '2026-12-11T11:30:00.000Z'
const finish = (sessionId: string, moves = 12): GameplayEvent => ({ type: 'game-completed', gameId: 'fifteen', outcome: 'solved', sessionId, moves })

class MemoryProgression implements ProgressionDatabase {
  raw: unknown
  queue = Promise.resolve()
  async read() { await this.queue; return structuredClone(this.raw) }
  update(change: (raw: unknown) => unknown): Promise<unknown> {
    const result = this.queue.then(() => {
      const next = change(structuredClone(this.raw))
      this.raw = structuredClone(next)
      return structuredClone(next)
    })
    this.queue = result.then(() => undefined, () => undefined)
    return result
  }
}

test('all eight game payloads preserve their genuine outcomes and distinct measurements', () => {
  const results: GameResult[] = [
    { gameId: 'solitaire', outcome: 'won', moves: 50 },
    { gameId: 'sudoku', outcome: 'solved', puzzleId: 'easy-1', difficulty: 'easy' },
    { gameId: 'pairs', outcome: 'won', turns: 10, boardSize: 'easy' },
    { gameId: 'word-search', outcome: 'solved', puzzleId: 'garden-1', theme: 'Garden', wordsFound: 8 },
    { gameId: 'fifteen', outcome: 'solved', moves: 10 },
    { gameId: 'mahjong', outcome: 'won', moves: 72, layout: 'turtle' },
    { gameId: 'noughts-crosses', outcome: 'lost', mode: 'computer', difficulty: 'standard', winner: 'O', moves: 6 },
    { gameId: 'flags', outcome: 'completed', mode: 'classic', correct: 0, questions: 10, region: 'all' },
  ]
  let record = emptyProgression('player', now)
  for (const result of results) record = applyGameplayEvent(record, { type: 'game-completed', sessionId: result.gameId, ...result }, now).record
  assert.equal(Object.values(record.games).reduce((total, game) => total + game.completed, 0), 8)
  assert.equal(record.games['noughts-crosses']?.outcomes.lost, 1)
  assert.equal(record.games.flags?.outcomes['classic-completed'], 1)
  assert.equal(record.games.flags?.outcomes.won, undefined)
  assert.equal(record.bests['word-search/moves'], undefined)
  assert.equal(record.bests['sudoku/moves'], undefined)
  assert.equal(record.achievements['three-games'].progress, 0, 'no invented starts from old completed saves')
  assert.deepEqual(parseProgression(JSON.parse(JSON.stringify(record))), record)
})

test('deduplicates starts and old completions after other sessions and JSON reload', async () => {
  const database = new MemoryProgression()
  const start: GameplayEvent = { type: 'game-started', gameId: 'fifteen', sessionId: 'a', context: {} }
  await Promise.all([recordGameplayEvent(start, database, now), recordGameplayEvent(start, database, now)])
  await recordGameplayEvent(finish('a'), database, now)
  await recordGameplayEvent(finish('b'), database, later)
  database.raw = JSON.parse(JSON.stringify(database.raw))
  const before = await database.read()
  await Promise.all([recordGameplayEvent(finish('a'), database, later), recordGameplayEvent(finish('b'), database, later)])
  assert.deepEqual(await database.read(), before)
  const record = parseProgression(await database.read())
  assert.equal(record.games.fifteen?.started, 1)
  assert.equal(record.games.fifteen?.completed, 2)
  assert.equal(record.achievements['first-finish'].unlockedAt, now)
  assert.equal(record.entitlements['first-finish-mark'].unlockedAt, now)
})

test('concurrent unique results accumulate; three-puzzle milestone unlocks only once', async () => {
  const database = new MemoryProgression()
  await Promise.all(Array.from({ length: 3 }, (_, index) => recordGameplayEvent(finish(String(index)), database, now)))
  let record = parseProgression(await database.read())
  assert.equal(record.games.fifteen?.completed, 3)
  assert.deepEqual(record.achievements['fifteen-three'], { progress: 3, unlockedAt: now })
  await recordGameplayEvent(finish('fourth'), database, later)
  record = parseProgression(await database.read())
  assert.equal(record.achievements['fifteen-three'].unlockedAt, now)
})

test('cross-game exploration increments without streaks, expiry or fabricated history', () => {
  let record = emptyProgression('player', now)
  for (const gameId of ['pairs', 'flags', 'sudoku'] as const) record = applyGameplayEvent(record, { type: 'game-started', gameId, sessionId: gameId, context: {} }, later).record
  assert.equal(record.achievements['three-games'].progress, 3)
  assert.equal(record.achievements['first-finish'].progress, 0)
  const afterBreak = applyGameplayEvent(record, { type: 'game-started', gameId: 'pairs', sessionId: 'return', context: {} }, '2027-12-10T00:00:00Z').record
  assert.equal(afterBreak.achievements['three-games'].unlockedAt, later)
})

test('personal best improvements compare only compatible measurements, not first results or ties', () => {
  let record = emptyProgression('player', now)
  for (const [session, moves] of [['a', 20], ['b', 20], ['c', 10]] as const) record = applyGameplayEvent(record, finish(session, moves), now).record
  assert.equal(record.history.filter(event => event.type === 'personal-best-improved').length, 1)
  assert.equal(record.bests['fifteen/moves'].value, 10)
  for (const boardSize of ['easy', 'more'] as const) record = applyGameplayEvent(record, { type: 'game-completed', gameId: 'pairs', outcome: 'won', sessionId: boardSize, boardSize, turns: 15 }, now).record
  assert.equal(record.bests['pairs/easy/turns'].value, 15)
  assert.equal(record.bests['pairs/more/turns'].value, 15)
})

test('Flags practice awards learning without converting retries into score or wins', () => {
  const result = applyGameplayEvent(emptyProgression('player', now), { type: 'game-completed', gameId: 'flags', sessionId: 'practice', outcome: 'completed', mode: 'practice', learned: 10, additionalAttempts: 6, region: 'all' }, now)
  assert.ok(result.unlockedIds.includes('flags-practice'))
  assert.deepEqual(result.record.bests, {})
  assert.deepEqual(result.record.games.flags?.outcomes, { 'practice-completed': 1 })
})

test('rejects malformed events and contradictory Noughts results', () => {
  assert.equal(isGameplayEvent({ ...finish('a'), moves: -1 }), false)
  assert.equal(isGameplayEvent({ ...finish('a'), gameId: 'unknown' }), false)
  assert.equal(isGameplayEvent({ type: 'game-completed', gameId: 'noughts-crosses', sessionId: 'a', mode: 'computer', outcome: 'won', winner: 'O', difficulty: 'easy', moves: 6 }), false)
  assert.equal(isGameplayEvent({ type: 'game-completed', gameId: 'flags', sessionId: 'a', outcome: 'won', mode: 'classic', correct: 11, questions: 10, region: 'all' }), false)
})

test('unknown schema and damaged data stay untouched until an explicit reset', async () => {
  for (const raw of [{ schemaVersion: 99, futureData: ['keep'] }, { ...emptyProgression('player', now), achievements: { broken: { progress: -1 } } }]) {
    const database = new MemoryProgression()
    database.raw = raw
    assert.equal(await recordGameplayEvent(finish('a'), database, now), false)
    assert.deepEqual(database.raw, raw)
    assert.equal((await readProgression(database)).status, 'unavailable')
    assert.equal(await resetProgression(database), true)
    assert.equal((await readProgression(database)).status, 'available')
  }
})

test('failed commits award nothing; a retry can commit the same event', async () => {
  const database = new MemoryProgression()
  const failed: ProgressionDatabase = { read: () => database.read(), update: async change => { change(database.raw); throw new Error('quota/abort') } }
  assert.equal(await recordGameplayEvent(finish('a'), failed, now), false)
  assert.equal(database.raw, undefined)
  assert.equal(await recordGameplayEvent(finish('a'), database, now), true)
  assert.equal(parseProgression(database.raw).games.fifteen?.completed, 1)
})

test('reset preserves replay receipts and isolates new-session awards', async () => {
  const database = new MemoryProgression()
  await recordGameplayEvent(finish('old'), database, now)
  await resetProgression(database)
  await recordGameplayEvent(finish('old'), database, later)
  assert.deepEqual(parseProgression(database.raw).achievements, {})
  assert.equal(parseProgression(database.raw).history.length, 0)
  await recordGameplayEvent(finish('new'), database, later)
  assert.equal(parseProgression(database.raw).games.fifteen?.completed, 1)
})

test('bounded history never evicts completion deduplication', () => {
  let record = emptyProgression('player', now)
  for (let index = 0; index < 110; index++) record = applyGameplayEvent(record, finish(String(index)), now).record
  assert.equal(record.history.length, 100)
  assert.equal(Object.keys(record.receipts).length, 110)
  assert.equal(applyGameplayEvent(parseProgression(record), finish('0'), later).duplicate, true)
})

test('catalogues have unique IDs and valid rewards; free artwork needs no entitlement', () => {
  assert.equal(new Set(achievements.map(item => item.id)).size, achievements.length)
  assert.equal(new Set(cosmeticRewards.map(item => item.id)).size, cosmeticRewards.length)
  for (const achievement of achievements) for (const rewardId of achievement.rewardIds ?? []) assert.ok(cosmeticRewards.some(reward => reward.id === rewardId))
  assert.deepEqual(cosmeticRewards.filter(reward => reward.availability === 'existing-free').map(reward => reward.id), ['classic', 'heritage'])
})

const challenge = (): ChallengeDefinition => {
  const definition = { calendarDate: '2026-12-10', timezone: 'UTC' as const, gameId: 'fifteen' as const, seed: 42, difficulty: 'standard', generatorVersion: 'fifteen-v1', contentId: 'shuffle-100', completionRule: 'solve-or-win' as const }
  return { ...definition, id: challengeId(definition) }
}

test('daily identities include content/generator versions and use UTC across travel and DST', () => {
  assert.equal(challengeDate(new Date('2026-12-10T23:30:00-05:00')), '2026-12-11')
  const definition = challenge()
  assert.equal(isChallengeDefinition(definition, 'fifteen'), true)
  assert.notEqual(challengeId({ ...definition, generatorVersion: 'fifteen-v2' }), definition.id)
  assert.equal(isChallengeDefinition({ ...definition, calendarDate: '2026-02-31' }, 'fifteen'), false)
  assert.equal(isChallengeDefinition(definition, 'solitaire'), false)
})

test('challenge repeated attempts count per session, unlock once and retain first completion', () => {
  let record = emptyProgression('player', now)
  const event = { ...finish('attempt-a'), challenge: challenge() } as GameplayEvent
  record = applyGameplayEvent(record, event, now).record
  record = applyGameplayEvent(record, event, later).record
  record = applyGameplayEvent(record, { ...event, sessionId: 'attempt-b' }, later).record
  const completion = record.challenges[challenge().id]
  assert.equal(completion.attemptsCompleted, 2)
  assert.equal(completion.completedAt, now)
  assert.equal(record.history.filter(event => event.type === 'challenge-completed').length, 1)
})

test('existing engines reproduce deterministic content with injected random sources or stable puzzle IDs', () => {
  for (const generate of [
    (seed: number) => createPairsState('standard', seededRandom(seed)),
    (seed: number) => createMahjongState(seededRandom(seed)),
    (seed: number) => createShuffledFifteenState(seededRandom(seed)),
    (seed: number) => createFlagsGameState(seededRandom(seed)),
  ]) {
    assert.deepEqual(generate(42), generate(42))
    assert.notDeepEqual(generate(42), generate(43))
  }
  assert.deepEqual(createSudokuState(SUDOKU_PUZZLES[0].id), createSudokuState(SUDOKU_PUZZLES[0].id))
})
