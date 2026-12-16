import { atmospheres, type AtmosphereId } from './atmospheres.ts'

export type AmbientStatus = 'off' | 'paused' | 'loading' | 'playing' | 'unavailable'
type Loop = { source: AudioBufferSourceNode; gain: GainNode; ended: Promise<void>; retiring: boolean; finish: () => void }
type Environment = { context: () => AudioContext | undefined; allowed: () => boolean; changed: () => void }

// One ambient voice, independent of effect cooldowns/requests. Sequential fades
// rather than two-track crossfades keep silence, mute and rapid switching reliable.
export const createAmbientPlayer = (env: Environment) => {
  let selected: AtmosphereId = 'off', volume = .25, status: AmbientStatus = 'off', serial = 0
  let active: Loop | undefined, pending: Promise<void> | undefined, request: AbortController | undefined
  const decoded = new Map<AtmosphereId, AudioBuffer>()
  const publish = (value: AmbientStatus) => { if (status !== value) { status = value; env.changed() } }
  const invalidate = () => { serial++; request?.abort(); request = undefined; pending = undefined }
  const stop = (gentle: boolean): Promise<void> => {
    const loop = active, context = env.context()
    if (!loop) return Promise.resolve()
    if (!loop.retiring || !gentle) {
      loop.retiring = true
      const now = context?.currentTime ?? 0
      loop.gain.gain.cancelScheduledValues(now)
      loop.gain.gain.setValueAtTime(loop.gain.gain.value, now)
      if (gentle && context?.state === 'running') {
        loop.gain.gain.linearRampToValueAtTime(0, now + .28)
        loop.source.stop(now + .30)
      } else {
        loop.gain.gain.setValueAtTime(0, now)
        try { loop.source.stop() } catch { /* Already stopped. */ }
        // A suspended context can defer onended until another gesture. Disconnect
        // now and settle transition waiters, without waiting for its render thread.
        loop.finish()
      }
    }
    return loop.ended
  }
  const load = async (id: AtmosphereId, token: number) => {
    if (decoded.has(id)) return decoded.get(id)
    const item = atmospheres.find(item => item.id === id)
    if (!item) return
    for (const url of [item.asset.opus, item.asset.mp3]) {
      if (token !== serial || !env.allowed()) return
      if (!/^\/audio\/ambient\/[a-z0-9/-]+\.(opus|mp3)$/.test(url)) continue
      const controller = new AbortController(); request = controller
      try {
        const response = await fetch(url, { signal: controller.signal })
        if (!response.ok || Number(response.headers.get('content-length')) > 1000000) continue
        const data = await response.arrayBuffer()
        if (data.byteLength > 1000000 || token !== serial || !env.allowed()) return
        const context = env.context()
        if (!context) return
        const buffer = await context.decodeAudioData(data)
        if (token !== serial || !env.allowed()) return
        // Reject a wrong export before allocating a running loop. No silent substitution.
        if (buffer.duration < item.duration - .005 || buffer.duration > item.duration + .1 || buffer.numberOfChannels > 2) continue
        decoded.set(id, buffer)
        while (decoded.size > 2) decoded.delete(decoded.keys().next().value!)
        return buffer
      } catch { /* Missing/unsupported Opus tries MP3; failed selection stays silent. */ }
      finally { if (request === controller) request = undefined }
    }
  }
  const sync = (id: AtmosphereId, level: number, retry = false): Promise<void> => {
    const changed = id !== selected
    volume = level
    if (changed || retry) { selected = id; invalidate() }
    const context = env.context()
    if (id === 'off' || !env.allowed() || !context || volume === 0) {
      invalidate()
      void stop(id === 'off' && env.allowed())
      publish(id === 'off' ? 'off' : 'paused')
      return Promise.resolve()
    }
    if (active && !active.retiring && !changed && !retry) {
      const now = context.currentTime
      active.gain.gain.cancelScheduledValues(now)
      active.gain.gain.setTargetAtTime(volume, now, .12)
      publish('playing'); return Promise.resolve()
    }
    if (pending) return pending
    if (status === 'unavailable' && !changed && !retry) return Promise.resolve()
    const token = serial, quiet = stop(true)
    publish('loading')
    const task = (async () => {
      const [buffer] = await Promise.all([load(id, token), quiet])
      if (token !== serial || !env.allowed() || volume === 0) return
      if (!buffer) { publish('unavailable'); return }
      const current = env.context()
      if (!current) return
      const source = current.createBufferSource(), gain = current.createGain()
      source.buffer = buffer; source.loop = true
      source.loopStart = 0
      source.loopEnd = atmospheres.find(item => item.id === id)!.duration // Exact master length; ignores encoder tail padding.
      gain.gain.setValueAtTime(0, current.currentTime)
      gain.gain.linearRampToValueAtTime(volume, current.currentTime + .6)
      source.connect(gain); gain.connect(current.destination)
      let ended!: () => void
      let finished = false
      const loop: Loop = { source, gain, ended: new Promise<void>(resolve => { ended = resolve }), retiring: false, finish: () => {
        if (finished) return
        finished = true; source.disconnect(); gain.disconnect(); if (active === loop) active = undefined; ended()
      } }
      source.onended = loop.finish
      active = loop; source.start(); publish('playing')
    })().catch(() => { if (token === serial) { void stop(false); publish('unavailable') } }).finally(() => { if (pending === task) pending = undefined })
    pending = task; return task
  }
  return {
    sync,
    suspend: () => { invalidate(); void stop(false); publish(selected === 'off' ? 'off' : 'paused') },
    duck: () => {
      if (!active || active.retiring) return
      const now = env.context()!.currentTime
      active.gain.gain.cancelScheduledValues(now)
      active.gain.gain.setTargetAtTime(volume * .55, now, .10)
      active.gain.gain.setTargetAtTime(volume, now + .85, .25)
    },
    dispose: () => { invalidate(); void stop(false); decoded.clear() },
    inspect: () => ({ status, voices: active ? 1 : 0, buffers: decoded.size }),
  }
}
