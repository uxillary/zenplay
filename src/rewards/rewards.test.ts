import assert from 'node:assert/strict'
import test from 'node:test'
import { emptyProgression, parseProgression, applyGameplayEvent } from '../progression/model.ts'
import { readCollectionProgress, recordGameplayEvent, equipReward, clearRewardEquipment, resetProgression } from '../progression/service.ts'
import { evaluateRewards, rewards, rewardSlots, rewardProgress, equippedReward } from './catalogue.ts'
import type { ProgressionDatabase } from '../persistence/database.ts'
import type { GameplayEvent } from '../progression/types.ts'
import { readFileSync } from 'node:fs'

const first='2026-12-10T10:00:00Z',later='2026-12-11T12:00:00Z'
class Memory implements ProgressionDatabase {
  raw:unknown
  async read(){return structuredClone(this.raw)}
  async update(change:(raw:unknown)=>unknown){const next=change(structuredClone(this.raw));this.raw=structuredClone(next);return structuredClone(next)}
}
const win:GameplayEvent={type:'game-completed',sessionId:'real-hand',gameId:'solitaire',outcome:'won',moves:100}

test('eight usable accessories have stable identities, supported games, finite real requirements and no free-content locks',()=>{
  assert.equal(rewards.length,8);assert.equal(new Set(rewards.map(reward=>reward.id)).size,8)
  for(const reward of rewards){assert.ok(rewardSlots.includes(reward.slot));assert.ok(reward.games.length);assert.equal(reward.artworkRef,`reward/${reward.id}`);assert.ok(rewardProgress(null,reward).target>0);assert.equal(rewardProgress(null,reward).value,0)}
  assert.ok(!rewards.some(reward=>['classic','heritage','jade','linen','classic-blue'].includes(reward.id)))
  const record=emptyProgression('fresh',first);assert.deepEqual(evaluateRewards(record,first),[]);assert.deepEqual(record.entitlements,{})
})

test('satisfied requirements award once atomically; duplicates, failures and direct entry cannot fabricate new credit',async()=>{
  const db=new Memory()
  await recordGameplayEvent(win,db,first)
  const owned=parseProgression(db.raw)
  assert.deepEqual(owned.entitlements['laurel-back'],{unlockedAt:first,source:'achievement',sourceAchievement:'solitaire-first'})
  assert.equal(owned.entitlements['compass-back'],undefined)
  await recordGameplayEvent(win,db,later);assert.deepEqual(parseProgression(db.raw),owned)
  const fail:ProgressionDatabase={read:()=>db.read(),update:async change=>{change(structuredClone(db.raw));throw Error('abort')}}
  assert.equal(await equipReward('solitaire-back','laurel-back',fail,later),false);assert.deepEqual(parseProgression(db.raw),owned)
  const earlier=structuredClone(owned) as unknown as Record<string,unknown>;earlier.schemaVersion=3;delete earlier.equipment
  const entitlement=(earlier.entitlements as Record<string,unknown>);delete entitlement['laurel-back']
  db.raw=earlier
  await recordGameplayEvent({type:'game-started',gameId:'pairs',sessionId:'direct-new',context:{}},db,later)
  assert.deepEqual(parseProgression(db.raw).entitlements['laurel-back'],{unlockedAt:later,source:'achievement',sourceAchievement:'solitaire-first',recognisedFromHistory:true})
})

test('V3 migration preserves all original data, grants only reliable historical requirements, and keeps first ownership time',async()=>{
  const record=applyGameplayEvent(emptyProgression('existing',first),win,first).record
  const old={...record,schemaVersion:3} as Record<string,unknown>;delete old.equipment
  delete (old.entitlements as Record<string,unknown>)['laurel-back']
  const db=new Memory();db.raw=old
  const result=(await readCollectionProgress(db,later)).record!
  assert.equal(result.schemaVersion,4);assert.deepEqual(result.equipment,{})
  for(const key of ['games','history','receipts','challenges','tables','bests','achievements'] as const)assert.deepEqual(result[key],old[key])
  assert.deepEqual(result.entitlements['first-finish-mark'],record.entitlements['first-finish-mark'])
  assert.equal(result.entitlements['laurel-back'].unlockedAt,later)
  assert.equal(result.entitlements['wine-velvet'],undefined)
  const again=(await readCollectionProgress(db,'2026-12-12T12:00:00Z')).record!
  assert.deepEqual(again,result)
  const unsupported={...result,schemaVersion:99,keep:'future'};db.raw=unsupported
  assert.equal((await readCollectionProgress(db)).status,'unavailable');assert.equal(await equipReward('solitaire-back','laurel-back',db),false);assert.deepEqual(db.raw,unsupported)
})

test('cumulative requirements use recorded completions and preserve ownership independently of equipment and history',async()=>{
  let record=emptyProgression('player',first)
  for(let index=0;index<5;index++)record=applyGameplayEvent(record,{...win,sessionId:`hand-${index}`},first).record
  assert.deepEqual(record.entitlements['wine-velvet'],{unlockedAt:first,source:'gameplay',sourceRequirement:'completions/5'})
  const db=new Memory();db.raw=record
  assert.equal(await equipReward('solitaire-back','compass-back',db),false,'locked item cannot equip')
  assert.equal(await equipReward('mahjong-surface','laurel-back',db),false,'wrong game/slot cannot equip')
  assert.equal(await equipReward('solitaire-back','laurel-back',db,later),true)
  assert.equal(await equipReward('solitaire-surface','wine-velvet',db,later),true)
  const saved=parseProgression(db.raw);assert.equal(equippedReward(saved,'solitaire-back')?.id,'laurel-back')
  assert.equal(await equipReward('solitaire-back','laurel-back',db,'2026-12-12T00:00:00Z'),true)
  assert.deepEqual(parseProgression(db.raw),saved,'repeated equip is idempotent')
  assert.equal(await clearRewardEquipment(['solitaire-back'],db),true)
  assert.equal(equippedReward(parseProgression(db.raw),'solitaire-back'),null)
  assert.equal(equippedReward(parseProgression(db.raw),'solitaire-surface')?.id,'wine-velvet')
  assert.deepEqual(parseProgression(db.raw).entitlements,saved.entitlements)
  const forged={...saved,equipment:{'solitaire-back':{rewardId:'compass-back',equippedAt:first}}}
  assert.equal(equippedReward(forged,'solitaire-back'),null,'a stored locked override has a free fallback')
  await resetProgression(db);assert.deepEqual(parseProgression(db.raw).entitlements,{});assert.deepEqual(parseProgression(db.raw).equipment,{})
  await recordGameplayEvent({...win,sessionId:'hand-0'},db,later);assert.deepEqual(parseProgression(db.raw).entitlements,{},'old session receipts survive reset')
})

test('development inspection is isolated from persistence and only imported behind the development boundary',()=>{
  const main=readFileSync(new URL('../main.tsx',import.meta.url),'utf8')
  const fixture=readFileSync(new URL('./DevelopmentRewards.tsx',import.meta.url),'utf8')
  assert.match(main,/import\.meta\.env\.DEV && window\.location\.pathname === '\/dev\/rewards\/'/)
  assert.doesNotMatch(fixture,/from ['"].*(?:service|database|Provider|accessibility)['"]|localStorage|indexedDB|recordGameplayEvent/)
})
