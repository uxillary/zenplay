import assert from 'node:assert/strict'
import test from 'node:test'
import { createHash } from 'node:crypto'
import { availableWeek, collectedJourneyWeeks, JOURNEY_START, journeyDefinitions, journeyProgress, sceneForWeek, supportedJourneyChallenge, weekOf } from './catalogue.ts'
import { keepsakeSvg } from './artwork.ts'
import { dailyDefinitions, supportedChallenge, supportedDailyChallenge } from '../daily/catalogue.ts'
import { shiftDate } from '../daily/dates.ts'
import { generateDailyState } from '../daily/generation.ts'
import { createChallengePort } from '../daily/session.ts'
import { isPairsState } from '../games/pairs/model/persistence.ts'
import { isSudokuState } from '../games/sudoku/model/persistence.ts'
import { isWordSearchState } from '../games/wordSearch/model/persistence.ts'
import { isFifteenState } from '../games/fifteen/model/persistence.ts'
import { applyGameplayEvent, emptyProgression, isGameplayEvent, parseProgression } from '../progression/model.ts'
import type { ChallengeDefinition, GameplayEvent, ProgressionRecord } from '../progression/types.ts'
import type { ChallengeDatabase } from '../persistence/database.ts'
import { achievementProgress } from '../progression/catalogue.ts'
import { journalEntries } from '../progression/journal.ts'
import { resolveAppNavigation, appPathForNavigation } from '../app/navigation.ts'
import { validateDocument } from '../sync/validation.ts'
import { emptyDocument } from '../sync/contracts.ts'

const now = '2026-12-14T20:00:00Z'
const definitions = journeyDefinitions(JOURNEY_START)
const finish = (definition: ChallengeDefinition, sessionId = definition.id): GameplayEvent => {
  const result = definition.gameId === 'word-search' ? { gameId: 'word-search', outcome: 'solved', puzzleId: definition.contentId, theme: 'Garden', wordsFound: 6 } as const
    : definition.gameId === 'sudoku' ? { gameId: 'sudoku', outcome: 'solved', puzzleId: definition.contentId, difficulty: 'easy' } as const
      : definition.gameId === 'pairs' ? { gameId: 'pairs', outcome: 'won', boardSize: 'easy', turns: 12 } as const
        : { gameId: 'fifteen', outcome: 'solved', moves: 20 } as const
  return { type: 'game-completed', ...result, sessionId, challenge: definition }
}
const complete = (items = definitions) => items.reduce((record, definition, i) => applyGameplayEvent(record, finish(definition), `2026-12-14T20:00:0${i}Z`).record, emptyProgression('journey-player', now))
class MemoryChallenges implements ChallengeDatabase {
  values = new Map<string, unknown>()
  async get(id: string) { return structuredClone(this.values.get(id)) }
  async put(id: string, value: unknown) { this.values.set(id, structuredClone(value)) }
  async remove(id: string) { this.values.delete(id) }
  async clear() { this.values.clear() }
}

test('journeys use Monday UTC editions with no expiry and reject unavailable or malformed weeks', () => {
  assert.equal(weekOf('2026-12-20'), '2026-12-14')
  assert.equal(weekOf('2026-12-21'), '2026-12-21')
  assert.equal(weekOf('2027-01-01'), '2026-12-28')
  assert.equal(weekOf('2026-02-30'), '')
  assert.ok(availableWeek(JOURNEY_START, '2027-07-01'))
  assert.equal(availableWeek('2026-12-21','2026-12-20'), false)
  for (const week of ['2026-12-13','2026-12-15','2026-99-99','<script>']) assert.deepEqual(journeyDefinitions(week), [])
  assert.deepEqual(journeyDefinitions(JOURNEY_START,'future'), [])
})
test('the frozen four-stop schedule reproduces valid games across themes without changing Daily identities', () => {
  const validators = { 'word-search': isWordSearchState, sudoku: isSudokuState, pairs: isPairsState, fifteen: isFifteenState }
  for (let i=0;i<12;i++) {
    const week = shiftDate(JOURNEY_START, i*7), items = journeyDefinitions(week)
    assert.equal(items.length,4)
    assert.deepEqual(items.map(item => item.gameId), ['word-search','pairs','sudoku','fifteen'])
    assert.equal(new Set(items.map(item => item.id)).size,4)
    assert.deepEqual(journeyDefinitions(week), items)
    for (const item of items) {
      assert.ok(item.id.startsWith(`journey/${week}/`))
      assert.ok(supportedJourneyChallenge(item) && supportedChallenge(item))
      assert.equal(supportedDailyChallenge(item), false)
      assert.ok(validators[item.gameId as keyof typeof validators](generateDailyState(item)))
      assert.deepEqual(generateDailyState(item), generateDailyState(item))
      assert.ok(!dailyDefinitions(week).some(daily => daily.id === item.id))
    }
  }
  assert.deepEqual([0,1,2].map(i=>sceneForWeek(shiftDate(JOURNEY_START,7*i)).id), ['garden','shore','woodland'])
  assert.ok(dailyDefinitions(JOURNEY_START).every(item=>item.id.startsWith('daily/')))
  const editions = Array.from({length:12},(_,i)=>journeyDefinitions(shiftDate(JOURNEY_START,i*7)).map(definition=>({definition,state:generateDailyState(definition)})))
  assert.equal(createHash('sha256').update(JSON.stringify(editions)).digest('hex'),'bd96f1741d527e2c8dc5c62bba8d2df96aaa66069d1940f0b81c873a8bcccfdd','V1 archive puzzles must not change under existing identities')
})
test('weekly completions are deduplicated and cannot award Daily Table milestones or ordinary personal bests', () => {
  let record = complete()
  assert.ok(journeyProgress(record,JOURNEY_START).finished)
  assert.deepEqual(collectedJourneyWeeks(record),[JOURNEY_START])
  assert.equal(achievementProgress(record,{type:'daily-challenges',target:1}),0)
  assert.equal(achievementProgress(record,{type:'daily-games',target:1}),0)
  assert.equal(achievementProgress(record,{type:'daily-dates',target:1}),0)
  assert.deepEqual(record.tables,{})
  assert.deepEqual(record.bests,{})
  const first = structuredClone(record.challenges[definitions[0].id])
  record = applyGameplayEvent(record,finish(definitions[0],'replay'),'2027-01-01T00:00:00Z').record
  assert.equal(record.games['word-search']?.completed,1)
  assert.equal(record.challenges[definitions[0].id].completedAt,first.completedAt)
  assert.equal(record.challenges[definitions[0].id].attemptsCompleted,2)
  assert.deepEqual(collectedJourneyWeeks(record),[JOURNEY_START])
  const replayAgain = applyGameplayEvent(record,finish(definitions[0],'replay'),now)
  assert.ok(replayAgain.duplicate)
})
test('keepsakes require four verified stops from one edition and survive bounded Journal history', () => {
  const partial = complete(definitions.slice(0,3))
  assert.equal(journeyProgress(partial,JOURNEY_START).finished,false)
  assert.throws(()=>keepsakeSvg(partial,JOURNEY_START),/four journey stops/)
  const next = journeyDefinitions('2026-12-21')
  const mixed = applyGameplayEvent(partial,finish(next[3]),now).record
  assert.deepEqual(collectedJourneyWeeks(mixed),[])
  const record = complete(); record.history=[]
  const restored = parseProgression(JSON.parse(JSON.stringify(record)))
  assert.deepEqual(collectedJourneyWeeks(restored),[JOURNEY_START])
  const svg = keepsakeSvg(restored,JOURNEY_START)
  assert.match(svg,/The garden gate/)
  assert.match(svg,/Week of 14 Dec/)
  assert.doesNotMatch(svg,/<script|foreignObject|journey-player|(?:href|src)=["']https?:|account|payment/i)
  assert.equal(journalEntries(restored).filter(entry=>entry.id===`journey:${JOURNEY_START}`).length,1)
  assert.ok(journalEntries(restored).filter(entry=>entry.journeyWeek).every(entry=>!entry.dailyDate&&entry.kind!=='daily'))
})
test('forged journey configurations and wrong puzzle results cannot create earned completion receipts', () => {
  const forged = {...definitions[0],seed:definitions[0].seed+1}
  assert.equal(supportedChallenge(forged),false)
  assert.equal(isGameplayEvent(finish(forged)),false)
  const wrong = {...finish(definitions[0]),puzzleId:'animals-1'}
  assert.equal(isGameplayEvent(wrong),false)
  const record = complete()
  record.challenges[definitions[0].id].definition=forged
  assert.equal(journeyProgress(record,JOURNEY_START).finished,false)
})
test('journey attempts use separate storage keys, restore exact puzzles and preserve unknown saved formats', async () => {
  const database = new MemoryChallenges(), definition=definitions[1]
  const port=createChallengePort(definition,()=>generateDailyState(definition),isPairsState,database)
  const state=port.initial(), session={sessionId:'weekly-attempt',createdAt:now}
  const daily=dailyDefinitions(JOURNEY_START).find(item=>item.gameId==='pairs')!
  database.values.set(daily.id,{untouched:'daily attempt'})
  assert.ok(await port.save(state,session))
  const loaded=await port.load(); assert.equal(loaded.status,'loaded')
  if(loaded.status==='loaded') assert.deepEqual(loaded.save.state,state)
  assert.equal(port.backLabel,'Back to journey')
  assert.deepEqual(database.values.get(daily.id),{untouched:'daily attempt'})
  const future={...(database.values.get(definition.id) as object),schemaVersion:99}
  database.values.set(definition.id,future)
  await assert.rejects(port.load(),/unsupported version/)
  assert.equal(await port.save(state,session),false)
  assert.deepEqual(database.values.get(definition.id),future)
})
test('journey links preserve edition and stop; continuity accepts the additive challenge records', () => {
  const navigation=resolveAppNavigation('/journeys/',null,new Set(),'?week=2026-12-14&step=2')
  assert.equal(navigation.screen,'journeys')
  assert.equal(appPathForNavigation(navigation),'/journeys/?week=2026-12-14&step=2')
  const record: ProgressionRecord=complete()
  const document=emptyDocument();document.values['progress/base']=record
  assert.doesNotThrow(()=>validateDocument(document))
  const dailyOnly = dailyDefinitions(JOURNEY_START).reduce((value,item)=>applyGameplayEvent(value,finish(item),now).record,emptyProgression('daily-player',now))
  assert.equal(Object.keys(dailyOnly.tables).length,1)
  assert.deepEqual(collectedJourneyWeeks(dailyOnly),[])
})
