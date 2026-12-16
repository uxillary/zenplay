import test, { type TestContext } from 'node:test'
import assert from 'node:assert/strict'
import { createAmbientPlayer } from './ambient.ts'
import { createAudioService } from './service.ts'
import { parseAudioPreferences } from './preferences.ts'

const fixture = () => {
  let allowed = true
  const ramps: number[] = [], sources: { loop?: boolean; onended?: () => void; stopped: boolean; start: () => void; stop: () => void; connect: () => void; disconnect: () => void }[] = []
  let simultaneous = 0, maximum = 0
  const context = {
    state: 'running', currentTime: 0, sampleRate: 48000, destination: {},
    resume: async () => { context.state = 'running' }, suspend: async () => { context.state = 'suspended' }, close: async () => { context.state = 'closed' },
    createBuffer: () => ({ copyToChannel: () => {} }),
    decodeAudioData: async () => ({ duration: 30, numberOfChannels: 2 }),
    createGain: () => ({ gain: { value: .25, cancelScheduledValues: () => {}, setValueAtTime: (v: number) => { ramps.push(v) }, linearRampToValueAtTime: (v: number) => { ramps.push(v) }, setTargetAtTime: (v: number) => { ramps.push(v) } }, connect: () => {}, disconnect: () => {} }),
    createBufferSource: () => {
      const source = { stopped: false, loop: false, onended: undefined as (() => void) | undefined, start: () => { if (source.loop) { simultaneous++; maximum = Math.max(maximum, simultaneous) } }, stop: () => { if (!source.stopped) { source.stopped = true; if (source.loop) simultaneous--; queueMicrotask(() => source.onended?.()) } }, connect: () => {}, disconnect: () => {} }
      sources.push(source); return source
    },
  }
  const player = createAmbientPlayer({ context: () => context as unknown as AudioContext, allowed: () => allowed, changed: () => {} })
  return { player, context, sources, ramps, allowed: (v: boolean) => { allowed = v }, maximum: () => maximum }
}
const stubFetch = (t: TestContext, fn?: typeof fetch) => {
  let requests = 0
  t.mock.method(globalThis, 'fetch', fn ?? (async () => { requests++; return new Response(new Uint8Array([1, 2, 3])) }))
  return () => requests
}

test('selection is opt-in; Off, paused selection and zero volume perform no requests', async t => {
  const requests = stubFetch(t), f = fixture()
  await f.player.sync('off', .25); assert.equal(requests(), 0)
  f.allowed(false); await f.player.sync('rainy-afternoon', .25); assert.equal(requests(), 0)
  assert.equal(f.player.inspect().status, 'paused')
  f.allowed(true); await f.player.sync('rainy-afternoon', 0); assert.equal(requests(), 0)
  await f.player.sync('rainy-afternoon', .25); assert.equal(requests(), 1); assert.equal(f.player.inspect().voices, 1)
  f.player.dispose()
})
test('immediate/rapid selection changes settle on one loop; volume and ducking do not restart it', async t => {
  const requests = stubFetch(t), f = fixture()
  await f.player.sync('rainy-afternoon', .25)
  const switching = f.player.sync('midnight', .3), last = f.player.sync('rainy-afternoon', .3)
  await Promise.all([switching, last])
  assert.equal(f.maximum(), 1); assert.equal(f.player.inspect().status, 'playing')
  const starts = f.sources.length
  await f.player.sync('rainy-afternoon', .5); f.player.duck()
  assert.equal(f.sources.length, starts); assert.ok(f.ramps.includes(.5 * .55)); assert.equal(f.ramps.at(-1), .5)
  assert.ok(requests() <= 2)
  await f.player.sync('off', .25); await Promise.resolve(); assert.equal(f.player.inspect().voices, 0)
  f.player.dispose(); assert.equal(f.player.inspect().buffers, 0)
})
test('suspension and mute cancel an in-flight selection without late playback', async t => {
  let release!: (response: Response) => void
  stubFetch(t, (() => new Promise<Response>(resolve => { release = resolve })) as typeof fetch)
  const f = fixture(), opening = f.player.sync('rainy-afternoon', .25)
  f.allowed(false); f.player.suspend(); release(new Response(new Uint8Array([1])))
  await opening
  assert.equal(f.sources.length, 0); assert.equal(f.player.inspect().buffers, 0); assert.equal(f.player.inspect().status, 'paused')
})
test('unsupported Opus tries MP3; missing files fail silently until explicit retry', async t => {
  const urls: string[] = []
  stubFetch(t, (async url => { urls.push(String(url)); return new Response('', { status: 404 }) }) as typeof fetch)
  const f = fixture()
  await f.player.sync('midnight', .25); assert.equal(urls.length, 2); assert.equal(f.player.inspect().status, 'unavailable')
  await f.player.sync('midnight', .3); assert.equal(urls.length, 2)
  await f.player.sync('midnight', .3, true); assert.equal(urls.length, 4)
  t.mock.method(globalThis, 'fetch', async () => new Response(new Uint8Array([1])))
  await f.player.sync('midnight', .25, true); assert.equal(f.player.inspect().status, 'playing'); f.player.dispose()
})
test('ambient controls and celebrations preserve accepted effects; master mute stops both', async t => {
  stubFetch(t); const f = fixture()
  const service = createAudioService({ createContext: () => f.context as unknown as AudioContext, read: () => JSON.stringify({ enabled: true }), write: () => {}, hidden: () => false, now: () => 0 })
  await service.activate(); service.play('card-move')
  const effect = f.sources.at(-1)!
  service.update({ atmosphere: 'midnight' }); await service.startAmbient()
  assert.equal(effect.stopped, false)
  const ambient = f.sources.at(-1)!
  service.update({ ambientVolume: .4 }); assert.equal(effect.stopped, false); assert.equal(ambient.stopped, false)
  service.play('complete'); assert.equal(effect.stopped, true); assert.equal(ambient.stopped, false)
  service.update({ effectsVolume: 0 }); assert.equal(ambient.stopped, false)
  service.update({ muted: true }); await Promise.resolve(); assert.equal(ambient.stopped, true)
  service.dispose()
  assert.equal(parseAudioPreferences('{"enabled":true}').atmosphere, 'off')
  assert.equal(parseAudioPreferences('{"atmosphere":"unknown"}').atmosphere, 'off')
})
