import assert from 'node:assert/strict'
import test from 'node:test'
import { createHash } from 'node:crypto'
import { JOURNEY_START, journeyTrails, journeyDefinitions, journeyRouteDefinitions, journeyProgress, collectedJourneyRoutes, collectedJourneyWeeks, supportedJourneyChallenge, trailForDefinition, sceneForWeek } from './catalogue.ts'
import { journeyArtwork, keepsakeSvg } from './artwork.ts'
import { dailyDefinitions, supportedDailyChallenge } from '../daily/catalogue.ts'
import { generateDailyState } from '../daily/generation.ts'
import { createChallengePort } from '../daily/session.ts'
import { shiftDate } from '../daily/dates.ts'
import { isPairsState } from '../games/pairs/model/persistence.ts'
import { isSudokuState } from '../games/sudoku/model/persistence.ts'
import { isFifteenState } from '../games/fifteen/model/persistence.ts'
import { isWordSearchState } from '../games/wordSearch/model/persistence.ts'
import { JOURNEY_WORD_SEARCH_PUZZLES, WORD_SEARCH_PUZZLES, findWordSearchPuzzle, validateWordSearchPuzzle } from '../games/wordSearch/model/puzzles.ts'
import { applyGameplayEvent, emptyProgression, parseProgression } from '../progression/model.ts'
import { journalEntries } from '../progression/journal.ts'
import type { ChallengeDefinition, GameResult, GameplayEvent } from '../progression/types.ts'
import type { ChallengeDatabase } from '../persistence/database.ts'
import { resolveAppNavigation, appPathForNavigation } from '../app/navigation.ts'
import { emptyDocument } from '../sync/contracts.ts'
import { validateDocument } from '../sync/validation.ts'

const week = JOURNEY_START, now = '2026-12-15T12:00:00Z'
const finish = (definition: ChallengeDefinition): GameplayEvent => {
  const result: GameResult = definition.gameId === 'word-search' ? { gameId: 'word-search', outcome: 'solved', puzzleId: definition.contentId, theme: findWordSearchPuzzle(definition.contentId)!.theme, wordsFound: 6 }
    : definition.gameId === 'sudoku' ? { gameId: 'sudoku', outcome: 'solved', puzzleId: definition.contentId, difficulty: definition.difficulty as 'easy' | 'medium' | 'hard' }
      : definition.gameId === 'pairs' ? { gameId: 'pairs', outcome: 'won', boardSize: definition.difficulty as 'easy' | 'standard' | 'more', turns: 24 }
        : { gameId: 'fifteen', outcome: 'solved', moves: 40 }
  return { type: 'game-completed', ...result, sessionId: `finish:${definition.id}`, challenge: definition }
}
const complete = (definitions: ChallengeDefinition[]) => definitions.reduce((record, definition) => applyGameplayEvent(record, finish(definition), now).record, emptyProgression('route-player', now))
class MemoryChallenges implements ChallengeDatabase {
  values = new Map<string, unknown>()
  async get(id: string) { return structuredClone(this.values.get(id)) }
  async put(id: string, value: unknown) { this.values.set(id, structuredClone(value)) }
  async remove(id: string) { this.values.delete(id) }
  async clear() { this.values.clear() }
}

test('four routes have disjoint, repeatable definitions and valid engine states across twelve weeks', () => {
  const validators = { 'word-search': isWordSearchState, pairs: isPairsState, sudoku: isSudokuState, fifteen: isFifteenState }
  for (let index = 0; index < 12; index++) {
    const date = shiftDate(week, index * 7), definitions = journeyTrails.flatMap(trail => journeyRouteDefinitions(date, trail))
    assert.equal(new Set(definitions.map(item => item.id)).size, 16)
    assert.equal(new Set(definitions.filter(item => item.gameId === 'sudoku').map(item => item.contentId)).size, 4, 'Each route should offer a different Sudoku that week')
    assert.deepEqual(journeyRouteDefinitions(date), journeyDefinitions(date))
    for (const definition of definitions) {
      assert.ok(supportedJourneyChallenge(definition))
      assert.equal(supportedDailyChallenge(definition), false)
      assert.ok(validators[definition.gameId as keyof typeof validators](generateDailyState(definition)))
      assert.deepEqual(generateDailyState(definition), generateDailyState(definition))
      assert.ok(trailForDefinition(definition))
    }
  }
  assert.deepEqual(journeyRouteDefinitions('2026-12-15', 'orchard'), [])
  const forged = { ...journeyRouteDefinitions(week, 'orchard')[0], seed: 0 }
  assert.equal(supportedJourneyChallenge(forged), false)
  const fixtures = Array.from({ length: 12 }, (_, index) => journeyTrails.filter(trail => trail !== 'classic').map(trail =>
    journeyRouteDefinitions(shiftDate(week, index * 7), trail).map(definition => ({ definition, state: generateDailyState(definition) }))))
  assert.equal(createHash('sha256').update(JSON.stringify(fixtures)).digest('hex'), 'b25089bab6350761171a98fde95c62702fa265d3e748212443a89f94d897e576', 'Expanded v1 identities and puzzles must remain reproducible')
})

test('six new themed boards validate while the ordinary twelve-board catalogue is retained', () => {
  assert.equal(WORD_SEARCH_PUZZLES.length, 12)
  assert.equal(JOURNEY_WORD_SEARCH_PUZZLES.length, 6)
  assert.equal(createHash('sha256').update(JSON.stringify(JOURNEY_WORD_SEARCH_PUZZLES)).digest('hex'), 'c13f54efd1717597df59ee9f47d5c2cd498dd50c7bc778d6c3f6b632c18f024d', 'Route word grids must not change under existing puzzle IDs')
  assert.equal(new Set(JOURNEY_WORD_SEARCH_PUZZLES.map(puzzle => puzzle.id)).size, 6)
  for (const puzzle of JOURNEY_WORD_SEARCH_PUZZLES) {
    assert.ok(validateWordSearchPuzzle(puzzle))
    assert.equal(puzzle.words.length, 6)
    assert.equal(findWordSearchPuzzle(puzzle.id), puzzle)
  }
})

test('completions, journal entries and private SVG keepsakes are isolated per route', () => {
  const orchard = journeyRouteDefinitions(week, 'orchard')
  const mixed = complete(journeyTrails.map(trail => journeyRouteDefinitions(week, trail)[0]))
  assert.equal(collectedJourneyRoutes(mixed).length, 0)
  const record = complete(orchard)
  assert.ok(journeyProgress(record, week, 'orchard').finished)
  assert.equal(journeyProgress(record, week).finished, false)
  assert.equal(journeyProgress(record, week, 'riverside').finished, false)
  assert.deepEqual(collectedJourneyWeeks(record), [])
  assert.deepEqual(collectedJourneyRoutes(record), [{ week, trail: 'orchard' }])
  assert.deepEqual(record.tables, {})
  assert.deepEqual(record.bests, {})
  const replay = applyGameplayEvent(record, finish(orchard[0]), now).record
  assert.equal(collectedJourneyRoutes(replay).length, 1)
  assert.throws(() => keepsakeSvg(record, week, 'riverside'), /Finish all four/)
  const svg = keepsakeSvg(record, week, 'orchard')
  assert.match(svg, /An apple from the orchard/)
  assert.doesNotMatch(svg, /route-player|<script|<image|foreignObject/)
  assert.ok(journalEntries(record).some(entry => entry.id === `journey:${week}:orchard` && entry.detail.includes('Through the orchard')))
  const parsed = parseProgression(record)
  assert.ok(parsed)
  assert.deepEqual(collectedJourneyRoutes(parsed), [{ week, trail: 'orchard' }])
  const document = emptyDocument(); document.values['progress/base'] = record
  assert.doesNotThrow(() => validateDocument(document))
})

test('route saves restore independently and do not replace classic, Daily or future-format attempts', async () => {
  const database = new MemoryChallenges(), classic = journeyDefinitions(week)[1], orchard = journeyRouteDefinitions(week, 'orchard')[1]
  const first = createChallengePort(classic, () => generateDailyState(classic), isPairsState, database)
  const second = createChallengePort(orchard, () => generateDailyState(orchard), isPairsState, database)
  await first.save(first.initial(), { sessionId: 'classic', createdAt: now })
  const original = structuredClone(database.values.get(classic.id))
  const daily = dailyDefinitions(week)[0]
  database.values.set(daily.id, { untouched: 'daily' })
  await second.save(second.initial(), { sessionId: 'orchard', createdAt: now })
  const loaded = await second.load()
  assert.equal(loaded.status, 'loaded')
  if (loaded.status === 'loaded') assert.deepEqual(loaded.save.state, second.initial())
  assert.deepEqual(database.values.get(classic.id), original)
  assert.deepEqual(database.values.get(daily.id), { untouched: 'daily' })
  const future = { ...(database.values.get(orchard.id) as object), schemaVersion: 99 }
  database.values.set(orchard.id, future)
  await assert.rejects(second.load(), /unsupported version/)
  assert.equal(await second.save(second.initial(), { sessionId: 'blocked', createdAt: now }), false)
  assert.deepEqual(database.values.get(orchard.id), future)
})

test('expanded deep links retain the route and all postcard scenes are distinct and self-contained', () => {
  const legacy = resolveAppNavigation('/journeys/', null, new Set(), '?week=2026-12-14&step=2')
  assert.equal(appPathForNavigation(legacy), '/journeys/?week=2026-12-14&step=2')
  const images = new Set<string>()
  for (const trail of journeyTrails) {
    const search = `?week=${week}&step=2${trail === 'classic' ? '' : `&trail=${trail}`}`
    const navigation = resolveAppNavigation('/journeys/', null, new Set(), search)
    assert.equal(appPathForNavigation(navigation), `/journeys/${search}`)
    const svg = journeyArtwork(week, false, trail)
    assert.ok(svg.includes(sceneForWeek(week, trail).name))
    assert.doesNotMatch(svg, /<script|<image|foreignObject/)
    images.add(svg)
  }
  assert.equal(images.size, 4)
})
