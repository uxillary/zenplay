import test from 'node:test'
import assert from 'node:assert/strict'
import { createAudioService } from './service.ts'
import { defaultAudio, parseAudioPreferences } from './preferences.ts'
import { soundEvents, type Recipe, type SoundEvent } from './catalogue.ts'
import { recipeDuration, synthesize } from './synthesis.ts'

const fixture = (raw: string | null = null) => {
  let stored = raw, hidden = false, now = 0, starts = 0, stopped = 0, created = 0, closed = 0
  const sources: { onended?: () => void; start: () => void; stop: () => void; connect: () => void; disconnect: () => void }[] = []
  const context = {
    state: 'suspended', sampleRate: 48000, destination: {},
    resume: async () => { context.state = 'running' }, suspend: async () => { context.state = 'suspended' }, close: async () => { closed++; context.state = 'closed' },
    createBuffer: () => ({ copyToChannel: () => {} }),
    createGain: () => ({ gain: { value: 0 }, connect: () => {}, disconnect: () => {} }),
    createBufferSource: () => { const source = { start: () => { starts++ }, stop: () => { stopped++ }, connect: () => {}, disconnect: () => {}, onended: undefined as undefined | (() => void) }; sources.push(source); return source },
  }
  const service = createAudioService({ createContext: () => { created++; return context as unknown as AudioContext }, read: () => stored, write: value => { stored = value }, hidden: () => hidden, now: () => now })
  return { service, context, sources, time: (value: number) => { now = value }, hide: (value: boolean) => { hidden = value }, stats: () => ({ starts, stopped, created, closed, stored }) }
}

test('silent default and remembered opt-in still require activation; never queue old moves', async () => {
  const f = fixture()
  f.service.play('card-move'); assert.equal(await f.service.activate(), false); assert.equal(f.stats().created, 0)
  f.service.update({ enabled: true }); f.service.play('card-move'); assert.equal(f.stats().created, 0)
  assert.equal(await f.service.activate(), true); assert.equal(f.stats().starts, 0)
  f.service.play('card-move'); assert.equal(f.stats().starts, 1)
  const next = fixture(f.stats().stored)
  assert.equal(next.service.getSnapshot().enabled, true); next.service.play('match'); assert.equal(next.stats().created, 0)
  await next.service.activate(); next.service.play('match'); assert.equal(next.stats().starts, 1)
})
test('rapid gestures are bounded, completion replaces movement, repeated celebration is suppressed', async () => {
  const f = fixture(JSON.stringify({ enabled: true })); await f.service.activate()
  f.service.play('card-move'); f.service.play('card-move'); assert.equal(f.stats().starts, 1)
  f.time(70); f.service.play('tile-select'); f.time(140); f.service.play('piece-move')
  f.time(210); f.service.play('number-place'); assert.equal(f.stats().starts, 3)
  f.service.play('complete'); assert.equal(f.stats().starts, 4); assert.equal(f.stats().stopped, 3)
  f.time(300); f.service.play('reward'); f.service.play('match'); assert.equal(f.stats().starts, 4)
  f.sources.at(-1)!.onended!(); assert.equal(f.service.inspect().voices, 0)
  f.service.preview('reward'); f.service.preview('achievement')
  assert.equal(f.stats().starts, 6, 'deliberate audition immediately replaces the prior sound, including during a gameplay cooldown')
  assert.equal(f.service.inspect().voices, 1)
})
test('mute stops active voices and defeats pending activation; background cannot play or catch up', async () => {
  const f = fixture(JSON.stringify({ enabled: true })); await f.service.activate(); f.service.play('match')
  f.service.update({ muted: true }); assert.equal(f.stats().stopped, 1); assert.equal(f.context.state, 'suspended')
  f.time(500); f.service.play('card-turn'); assert.equal(f.stats().starts, 1)
  f.service.update({ muted: false }); const pending = f.service.activate(); f.service.update({ muted: true }); assert.equal(await pending, false)
  f.service.update({ muted: false }); await f.service.activate(); f.hide(true); f.service.suspend(); f.service.play('match')
  assert.equal(await f.service.activate(), false); f.hide(false); f.service.play('match'); assert.equal(f.stats().starts, 1)
  await f.service.activate(); assert.equal(f.stats().starts, 1)
  f.service.dispose(); assert.equal(f.stats().closed, 1); assert.equal(f.service.inspect().buffers, 0)
})
test('independent volumes persist and zero effects remain silent; invalid preferences recover safely', async () => {
  const f = fixture(JSON.stringify({ enabled: true, effectsVolume: 0, ambientVolume: .8 })); await f.service.activate()
  f.service.play('match'); assert.equal(f.stats().starts, 0)
  f.service.update({ effectsVolume: .2 }); assert.equal(parseAudioPreferences(f.stats().stored).ambientVolume, .8)
  assert.deepEqual(parseAudioPreferences('{'), defaultAudio)
  assert.deepEqual(parseAudioPreferences('{"enabled":"true","effectsVolume":9,"ambientVolume":-2}'), { ...defaultAudio, effectsVolume: 1, ambientVolume: 0 })
})
test('unavailable audio/storage cannot interrupt gameplay or controls', async () => {
  const service = createAudioService({ createContext: () => { throw Error('Unavailable') }, read: () => { throw Error('Denied') }, write: () => { throw Error('Denied') }, now: () => 0, hidden: () => false })
  service.update({ enabled: true }); assert.equal(await service.activate(), false); assert.equal(service.getSnapshot().unavailable, true)
  assert.doesNotThrow(() => service.play('complete')); service.dispose()
})
test('all events resolve to original, bounded, deterministic PCM with soft starts and no clipping', () => {
  for (const event of Object.keys(soundEvents) as SoundEvent[]) {
    const recipe: Recipe = soundEvents[event].recipe, samples = synthesize(recipe, 48000)
    assert.equal(samples.length, Math.ceil(recipeDuration(recipe) * 48000)); assert.ok(samples.length <= 48000)
    assert.ok(samples[0] === 0); assert.ok(Math.abs(samples.at(-1)!) < .0001)
    const peak = samples.reduce((p, value) => Math.max(p, Math.abs(value)), 0)
    assert.ok(peak > .01 && peak < .708, `${event}: peak ${peak}`)
    assert.deepEqual(samples, synthesize(recipe, 48000))
  }
})
