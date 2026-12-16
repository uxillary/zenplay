import test from 'node:test'
import assert from 'node:assert/strict'
import { ContinuityService, type Checkpoint, type SyncLocalPort } from './service.ts'
import { emptyDocument, type SyncDocument, type SyncTransport } from './contracts.ts'
import { mergeDocuments, replayProgress } from './merge.ts'
import { emptyProgression } from '../progression/model.ts'
import { validateDocument } from './validation.ts'
import type { GameplayEvent } from '../progression/types.ts'
import { materialize } from './browserData.ts'

const at = '2026-12-11T12:00:00.000Z'
class Local implements SyncLocalPort<SyncDocument> {
  document = emptyDocument(); bound?: string; checkpoints = new Map<string, Checkpoint>(); rejectApply = false
  async owner() { return this.bound }
  async bind(owner: string) { this.bound = owner }
  async checkpoint(owner: string) { return structuredClone(this.checkpoints.get(owner)) }
  async capture() { return { token: structuredClone(this.document), document: structuredClone(this.document) } }
  async apply(_token: SyncDocument, document: SyncDocument) { if (this.rejectApply) throw Error('Changed'); this.document = structuredClone(document) }
  async commit(owner: string, value: Checkpoint) { this.checkpoints.set(owner, structuredClone(value)) }
}
class Remote implements SyncTransport {
  rows = new Map<string, { revision: number; document: SyncDocument }>(); expired = false; races = 0
  async read(owner: string) { if (this.expired) throw Error('Expired'); return structuredClone(this.rows.get(owner) ?? { revision: 0, document: emptyDocument() }) }
  async compareAndSet(owner: string, revision: number, document: SyncDocument) {
    if (this.expired) throw Error('Expired')
    if (this.races-- > 0) return false
    if ((this.rows.get(owner)?.revision ?? 0) !== revision) return false
    this.rows.set(owner, { revision: revision + 1, document: structuredClone(document) }); return true
  }
}
const connect = async (local: Local, remote: Remote, owner = 'A') => { const service = new ContinuityService(local, remote); await service.authenticate(owner); await service.connect(); return service }
test('guest migration, two independent clients, concurrent changes and idempotent retries', async () => {
  const remote = new Remote(), a = new Local(), b = new Local()
  a.document.values['favourite/sudoku'] = true
  const first = await connect(a, remote), second = await connect(b, remote)
  assert.equal(b.document.values['favourite/sudoku'], true)
  a.document.values['favourite/pairs'] = true; b.document.values['favourite/fifteen'] = true
  remote.races = 1
  await Promise.all([first.sync(), second.sync()]); await first.sync(); await second.sync()
  assert.deepEqual(a.document.values, b.document.values)
  const revision = remote.rows.get('A')!.revision
  await first.sync(); await first.sync()
  assert.equal(remote.rows.get('A')!.revision, revision)
})
test('offline changes survive reconnect; expiry and local-write failure do not advance checkpoint', async () => {
  const remote = new Remote(), local = new Local(); let online = false
  const service = new ContinuityService(local, remote, () => online)
  await service.authenticate('A'); await service.connect()
  assert.equal(service.state.status, 'offline')
  local.document.values['favourite/mahjong'] = true; online = true; await service.sync()
  assert.equal(service.state.status, 'saved')
  const previous = local.checkpoints.get('A')!.lastSync
  remote.expired = true; local.document.values['favourite/flags'] = true; await service.sync()
  assert.equal(service.state.status, 'retry'); assert.equal(local.checkpoints.get('A')!.lastSync, previous)
  remote.expired = false; local.rejectApply = true; await service.sync()
  assert.equal(local.checkpoints.get('A')!.lastSync, previous)
  local.rejectApply = false; await service.sync(); assert.equal(service.state.status, 'saved')
})
test('account switching never uploads retained A data to B; sign-out and deletion retain local play', async () => {
  const remote = new Remote(), local = new Local(); local.document.values['favourite/flags'] = true
  const service = await connect(local, remote)
  await service.authenticate(); assert.equal(service.state.status, 'guest'); assert.equal(local.document.values['favourite/flags'], true)
  await service.authenticate('B'); await service.connect(); await service.sync()
  assert.equal(service.state.status, 'separate'); assert.equal(remote.rows.has('B'), false)
  remote.rows.delete('A'); remote.expired = true
  await service.authenticate('A'); await service.sync(); assert.equal(service.state.status, 'retry')
  assert.equal(local.document.values['favourite/flags'], true)
})
test('divergent preferences require explicit choice; stale choices cannot overwrite a third edit', async () => {
  const remote = new Remote(), a = new Local(), b = new Local()
  a.document.values['audio/effectsVolume'] = .4
  const first = await connect(a, remote), second = await connect(b, remote)
  a.document.values['audio/effectsVolume'] = .5; b.document.values['audio/effectsVolume'] = .8
  await first.sync(); await second.sync(); assert.equal(second.state.status, 'conflict')
  a.document.values['audio/effectsVolume'] = .6; await first.sync()
  await second.sync({ 'audio/effectsVolume': 'remote' }); assert.equal(second.state.status, 'conflict')
  await second.sync({ 'audio/effectsVolume': 'remote' }); assert.equal(second.state.status, 'saved')
  assert.equal(b.document.values['audio/effectsVolume'], .6); assert.equal(Object.keys(b.document.archive).length, 2)
})
test('save conflicts ignore clock order and keep both versions; ordinary and challenge namespaces are independent', () => {
  const base = emptyDocument(), local = emptyDocument(), remote = emptyDocument()
  local.values['save/sudoku'] = { updatedAt: '2099-01-01', state: 'local' }; remote.values['save/sudoku'] = { updatedAt: '2000-01-01', state: 'remote' }
  remote.values['daily/independent'] = 'daily'
  assert.equal(mergeDocuments(base, local, remote).conflicts.length, 1)
  const result = mergeDocuments(base, local, remote, { 'save/sudoku': 'remote' })
  assert.equal(result.document.values['daily/independent'], 'daily'); assert.equal(Object.keys(result.document.archive).length, 2)
})
test('unbounded session facts deduplicate completions and progression across clients', () => {
  const base = emptyProgression('player', at)
  const event: GameplayEvent = { type: 'game-completed', gameId: 'fifteen', sessionId: 'shared', outcome: 'solved', moves: 10 }
  const id = JSON.stringify([event.gameId, event.sessionId, event.type])
  const a = emptyDocument(), b = emptyDocument()
  a.values['progress/base'] = base; b.values['progress/base'] = base
  a.values['progress/events'] = { [id]: { event, at } }; b.values['progress/events'] = { [id]: { event, at } }
  const merged = mergeDocuments(emptyDocument(), a, b).document
  const replay = replayProgress({ base, events: merged.values['progress/events'] as NonNullable<typeof base.continuity>['events'] })
  assert.equal(replay.games.fifteen?.completed, 1)
  const stat = { schemaVersion: 1, gameId: 'fifteen', gamesStarted: 0, gamesCompleted: 0, totalMoves: 0, bestMoves: null, lastCompletedSessionId: null, completionBreakdown: {} }
  const values = { 'stats-base/fifteen': stat, 'stat/fifteen/complete/shared': { type: 'completed', moves: 10 } }
  const one = materialize(values).statistics[0] as typeof stat
  assert.equal(one.gamesCompleted, 1); assert.equal(one.totalMoves, 10)
})
test('legacy conflicts preserve earned ownership and unlocks, regardless of totals chosen', () => {
  const a = emptyDocument(), b = emptyDocument(), left = emptyProgression('A', at), right = emptyProgression('B', at)
  left.entitlements['test-reward'] = { unlockedAt: at, source: 'gameplay', sourceRequirement: 'test' }
  right.achievements['first-finish'] = { progress: 1, unlockedAt: at }
  a.values['progress/base'] = left; b.values['progress/base'] = right
  const merged = mergeDocuments(emptyDocument(), a, b, { 'progress/base': 'remote' })
  const result = merged.document.values['progress/base'] as typeof left
  assert.ok(result.entitlements['test-reward']); assert.ok(result.achievements['first-finish'].unlockedAt); assert.equal(Object.keys(merged.document.archive).length, 2)
})
test('future schemas, malformed events and commercial data fail closed', () => {
  assert.throws(() => validateDocument({ ...emptyDocument(), version: 2 }))
  assert.throws(() => validateDocument({ ...emptyDocument(), values: { purchases: true } }))
  assert.throws(() => validateDocument({ ...emptyDocument(), values: { 'progress/events': { invalid: { event: {}, at } } } }))
})
test('first connection unions favourite stars, then a later unstar travels', () => {
  const local = emptyDocument(), remote = emptyDocument()
  local.values['favourite/sudoku'] = false; remote.values['favourite/sudoku'] = true
  const initial = mergeDocuments(emptyDocument(), local, remote).document
  assert.equal(initial.values['favourite/sudoku'], true)
  local.values['favourite/sudoku'] = false
  assert.equal(mergeDocuments(initial, local, initial).document.values['favourite/sudoku'], false)
})
test('different historical statistics select a whole record instead of adding possibly overlapping events', () => {
  const a = emptyDocument(), b = emptyDocument()
  const baseline = { schemaVersion: 1, gameId: 'fifteen', gamesStarted: 0, gamesCompleted: 0, totalMoves: 0, bestMoves: null, lastCompletedSessionId: null, completionBreakdown: {} }
  a.values['stats-base/fifteen'] = baseline
  a.values['stat/fifteen/complete/shared'] = { type: 'completed', moves: 10 }
  b.values['stats-base/fifteen'] = { ...baseline, gamesCompleted: 1, totalMoves: 10, bestMoves: 10, lastCompletedSessionId: 'shared' }
  const proposed = mergeDocuments(emptyDocument(), a, b)
  assert.equal(proposed.conflicts.length, 1)
  const merged = mergeDocuments(emptyDocument(), a, b, { 'stats-base/fifteen': 'remote' })
  assert.equal((materialize(merged.document.values).statistics[0] as typeof baseline).gamesCompleted, 1)
  assert.ok(Object.values(merged.document.archive).some(item => item.key === 'stat/fifteen/complete/shared'))
})
test('auth change while a request is pending discards the old response', async () => {
  const local = new Local(), remote = new Remote(), service = await connect(local, remote)
  let release!: () => void
  const read = remote.read.bind(remote)
  remote.read = async owner => { await new Promise<void>(resolve => { release = resolve }); return read(owner) }
  const pending = service.sync(); await new Promise(resolve => setTimeout(resolve, 0))
  await service.authenticate('B'); release(); await pending
  assert.equal(service.state.status, 'separate'); assert.equal(remote.rows.has('B'), false)
})
