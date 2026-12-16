import assert from 'node:assert/strict'
import test from 'node:test'
import { achievements, evaluateAchievements, isAchievementEarned } from './catalogue.ts'
import { applyGameplayEvent, emptyProgression, parseProgression } from './model.ts'
import { readCollectionProgress, recordGameplayEvent } from './service.ts'
import { collectionSummary, journalEntries, resultDescription } from './journal.ts'
import { dailyDefinitions, shiftDate } from '../daily/catalogue.ts'
import type { GameplayEvent, GameResult, ProgressionRecord } from './types.ts'
import type { ProgressionDatabase } from '../persistence/database.ts'
import { rewards } from '../rewards/catalogue.ts'

const first='2026-12-10T10:00:00Z',later='2026-12-11T12:00:00Z'
const completed=(sessionId:string,result:GameResult):GameplayEvent=>({type:'game-completed',sessionId,...result})
class Memory implements ProgressionDatabase {
  raw:unknown
  async read(){return structuredClone(this.raw)}
  async update(change:(raw:unknown)=>unknown){const next=change(structuredClone(this.raw));this.raw=structuredClone(next);return structuredClone(next)}
}

test('all 27 requirements have genuine event paths and only one unlock per achievement',()=>{
  assert.equal(achievements.length,27)
  assert.equal(new Set(achievements.map(item=>item.id)).size,27)
  assert.ok(achievements.every(item=>item.artworkRef===`achievement/${item.id}`))
  let record=emptyProgression('player',first)
  const unlocks:string[]=[]
  const apply=(event:GameplayEvent)=>{const result=applyGameplayEvent(record,event,first);record=result.record;unlocks.push(...result.unlockedIds)}
  for(const gameId of ['solitaire','sudoku','pairs','word-search','fifteen','mahjong','noughts-crosses','flags'] as const)apply({type:'game-started',gameId,sessionId:gameId,context:{}})
  apply(completed('solitaire',{gameId:'solitaire',outcome:'won',moves:100}))
  apply(completed('mahjong',{gameId:'mahjong',outcome:'won',moves:72,layout:'turtle'}))
  apply(completed('words',{gameId:'word-search',outcome:'solved',puzzleId:'garden-1',theme:'Garden',wordsFound:6}))
  for(const difficulty of ['easy','medium','hard'] as const)apply(completed(difficulty,{gameId:'sudoku',outcome:'solved',difficulty,puzzleId:`${difficulty}-1`}))
  for(const boardSize of ['easy','standard','more'] as const)apply(completed(boardSize,{gameId:'pairs',outcome:'won',boardSize,turns:20}))
  apply(completed('better-pairs',{gameId:'pairs',outcome:'won',boardSize:'easy',turns:10}))
  for(let index=0;index<5;index++)apply(completed(`fifteen-${index}`,{gameId:'fifteen',outcome:'solved',moves:30-index}))
  apply(completed('computer',{gameId:'noughts-crosses',mode:'computer',difficulty:'standard',outcome:'won',winner:'X',moves:5}))
  apply(completed('draw',{gameId:'noughts-crosses',mode:'two-players',outcome:'draw',winner:null,moves:9}))
  for(const mode of ['classic','reverse'] as const)apply(completed(mode,{gameId:'flags',outcome:'completed',mode,region:'all',correct:4,questions:10}))
  apply(completed('practice',{gameId:'flags',outcome:'completed',mode:'practice',region:'all',learned:10,additionalAttempts:2}))
  for(let day=0;day<10;day++)for(const definition of dailyDefinitions(shiftDate('2026-12-10',day*3))){
    const result:GameResult=definition.gameId==='sudoku'?{gameId:'sudoku',outcome:'solved',difficulty:definition.difficulty as 'easy',puzzleId:definition.contentId}:definition.gameId==='pairs'?{gameId:'pairs',outcome:'won',boardSize:definition.difficulty as 'easy',turns:20}:definition.gameId==='fifteen'?{gameId:'fifteen',outcome:'solved',moves:20}:{gameId:'word-search',outcome:'solved',puzzleId:definition.contentId,theme:'Garden',wordsFound:6}
    const event={...completed(definition.id,result),challenge:definition} as GameplayEvent
    apply(event);apply(event)
  }
  for(const achievement of achievements){assert.equal(isAchievementEarned(record.achievements[achievement.id]),true,achievement.id);assert.equal(unlocks.filter(id=>id===achievement.id).length,1,achievement.id)}
  assert.equal(collectionSummary(record).earned,27)
  assert.deepEqual(Object.keys(record.entitlements).sort(),['first-finish-mark',...rewards.map(reward=>reward.id)].sort(),'all supported rewards are earned through their actual requirements')
})

test('V2 reconciliation recognises supported facts silently, without inventing unlock dates or history',async()=>{
  const existing=applyGameplayEvent(emptyProgression('existing',first),completed('old-win',{gameId:'solitaire',outcome:'won',moves:90}),first).record
  const raw:Record<string,unknown>={...existing,schemaVersion:2,achievements:{'first-finish':existing.achievements['first-finish']}}
  delete raw.observations
  const db=new Memory();db.raw=raw
  const result=await readCollectionProgress(db,later)
  assert.equal(result.status,'available')
  const record=result.record!
  assert.equal(record.schemaVersion,4)
  assert.deepEqual(record.games,existing.games)
  assert.deepEqual(record.history,existing.history)
  assert.deepEqual(record.receipts,existing.receipts)
  assert.deepEqual(record.entitlements,existing.entitlements)
  assert.equal(record.achievements['first-finish'].unlockedAt,first)
  assert.deepEqual(record.achievements['solitaire-first'],{progress:1,recognizedAt:later})
  assert.equal(journalEntries(record).some(entry=>entry.achievementId==='solitaire-first'),false,'recognition has no fabricated dated unlock entry')
  const revision=record.revision
  const again=await readCollectionProgress(db,'2026-12-12T00:00:00Z')
  assert.equal(again.record!.revision,revision)
  assert.equal(again.record!.achievements['solitaire-first'].recognizedAt,later)
  const next=applyGameplayEvent(again.record!,completed('new-win',{gameId:'solitaire',outcome:'won',moves:80}),later)
  assert.ok(!next.unlockedIds.includes('solitaire-first'))
  const direct=new Memory();direct.raw=raw
  await recordGameplayEvent({type:'game-started',gameId:'pairs',sessionId:'direct-game',context:{}},direct,later)
  const directRecord=parseProgression(direct.raw)
  assert.deepEqual(directRecord.achievements['solitaire-first'],{progress:1,recognizedAt:later},'direct game entry also keeps prior accomplishments undated')
})

test('observed grades and best improvements survive history eviction; missing old detail is never inferred',()=>{
  let record=emptyProgression('player',first)
  for(const difficulty of ['easy','medium','hard'] as const)record=applyGameplayEvent(record,completed(difficulty,{gameId:'sudoku',outcome:'solved',difficulty,puzzleId:`${difficulty}-1`}),first).record
  for(let index=0;index<110;index++)record=applyGameplayEvent(record,{type:'game-started',gameId:'pairs',sessionId:`start-${index}`,context:{}},later).record
  assert.equal(record.history.length,100)
  assert.equal(record.observations.sudokuDifficulties.length,3)
  assert.deepEqual(parseProgression(record).observations,record.observations)
  const older:Record<string,unknown>={...record,schemaVersion:2};delete older.observations
  const migrated=parseProgression(older)
  assert.deepEqual(migrated.observations.sudokuDifficulties,[],'aggregate completion totals do not establish missing difficulty evidence')
  assert.equal(isAchievementEarned(migrated.achievements['sudoku-spectrum']),true,'already earned emblems remain earned')
  const empty=emptyProgression('player',first)
  assert.deepEqual(evaluateAchievements(empty,later,true),[])
  assert.equal(collectionSummary(empty).earned,0)
})

test('malformed observations and future schemas stay untouched when collection cannot be read',async()=>{
  for(const raw of [{...emptyProgression('player',first),schemaVersion:99,unknown:'keep'}, {...emptyProgression('player',first),observations:{sudokuDifficulties:['invented'],pairsBoardSizes:[],improvedGames:[]}}]){
    const db=new Memory();db.raw=raw
    assert.equal((await readCollectionProgress(db,later)).status,'unavailable')
    assert.deepEqual(db.raw,raw)
  }
})

test('journal retains real outcomes and units rather than invented wins, durations or move counts',()=>{
  assert.match(resultDescription({gameId:'flags',outcome:'completed',mode:'classic',region:'all',correct:0,questions:10}),/0 of 10 correct/)
  assert.doesNotMatch(resultDescription({gameId:'flags',outcome:'completed',mode:'practice',region:'all',learned:10,additionalAttempts:3}),/won|lost|moves/)
  assert.equal(resultDescription({gameId:'noughts-crosses',mode:'computer',difficulty:'easy',outcome:'lost',winner:'O',moves:6}),'Computer round · Computer won')
  assert.match(resultDescription({gameId:'word-search',outcome:'solved',puzzleId:'garden-1',theme:'Garden',wordsFound:6}),/6 words found/)
  assert.doesNotMatch(resultDescription({gameId:'sudoku',outcome:'solved',puzzleId:'easy-1',difficulty:'easy'}),/moves|seconds|minutes/)
  assert.deepEqual(journalEntries(null),[])
})

test('journal coalesces challenge receipts with retained events, retains table dates and excludes recognition dates',()=>{
  let record=emptyProgression('player',first)
  const definition=dailyDefinitions('2026-12-10')[0]
  const event={...completed('daily',{gameId:'sudoku',outcome:'solved',puzzleId:definition.contentId,difficulty:'easy'}),challenge:definition} as GameplayEvent
  record=applyGameplayEvent(record,event,later).record
  const entries=journalEntries(record)
  assert.equal(entries.filter(entry=>entry.kind==='daily').length,1)
  assert.equal(entries.find(entry=>entry.kind==='daily')!.occurredAt,later)
  const truncated:ProgressionRecord={...record,history:[]}
  assert.equal(journalEntries(truncated).filter(entry=>entry.kind==='daily').length,1,'permanent first completion receipt still has its genuine date')
  assert.equal(journalEntries(truncated).find(entry=>entry.kind==='daily')!.occurredAt,later)
})
