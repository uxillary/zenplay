import { ambientAsset, effectAssets, isCelebration, soundEvents, type AudioAsset, type SoundEvent } from './catalogue.ts'
import { AUDIO_KEY, defaultAudio, parseAudioPreferences, type AudioPreferences } from './preferences.ts'
import { synthesize } from './synthesis.ts'

type Environment = {
  createContext: () => AudioContext
  read: () => string | null
  write: (value: string) => void
  hidden: () => boolean
  now: () => number
}
export const createAudioService = (env: Environment) => {
  let preferences: AudioPreferences
  try { preferences = parseAudioPreferences(env.read()) } catch { preferences = { ...defaultAudio } }
  let context: AudioContext | undefined, unavailable = false, activated = false, generation = 0
  let snapshot = { ...preferences, unavailable, ambientAvailable: Boolean(ambientAsset) }
  let lastTime = -Infinity, celebrationTime = -Infinity
  const recent = new Map<SoundEvent, number>(), buffers = new Map<string, AudioBuffer>(), loading = new Map<string, Promise<AudioBuffer | undefined>>()
  const voices = new Map<AudioBufferSourceNode, GainNode>(), listeners = new Set<() => void>()
  const requests = new Set<AbortController>(), failedAssets = new Set<string>()
  let ambient: AudioBufferSourceNode | undefined, ambientGain: GainNode | undefined
  const emit = () => { snapshot = { ...preferences, unavailable, ambientAvailable: Boolean(ambientAsset) }; listeners.forEach(listener => listener()) }
  const stopEffects = () => {
    generation++
    for (const [voice, gain] of voices) { try { voice.stop() } catch { /* Already ended. */ } voice.disconnect(); gain.disconnect() }
    voices.clear()
    requests.forEach(request => request.abort()); requests.clear()
  }
  const stop = () => {
    stopEffects()
    if (ambient) { try { ambient.stop() } catch { /* Already ended. */ } ambient.disconnect(); ambient = undefined }
    ambientGain?.disconnect(); ambientGain = undefined
  }
  const allowed = () => preferences.enabled && !preferences.muted && activated && !env.hidden() && context?.state === 'running'
  const suspend = () => { activated = false; stop(); void context?.suspend().catch(() => {}) }
  const update = (change: Partial<AudioPreferences>) => {
    preferences = parseAudioPreferences(JSON.stringify({ ...preferences, ...change }))
    try { env.write(JSON.stringify(preferences)) } catch { /* Session controls remain usable. */ }
    stopEffects() // Volume changes invalidate pending effects without cutting a future loop.
    if (ambientGain) ambientGain.gain.value = preferences.ambientVolume
    if (!preferences.enabled || preferences.muted) suspend()
    emit()
  }
  const load = (key: string, asset: AudioAsset): Promise<AudioBuffer | undefined> => {
    if (buffers.has(key)) return Promise.resolve(buffers.get(key))
    if (failedAssets.has(key)) return Promise.resolve(undefined)
    if (loading.has(key)) return loading.get(key)!
    const token = generation
    const task = (async () => {
      for (const url of [asset.opus, asset.mp3]) {
        if (!allowed()) return
        // Same-origin reviewed files only; no remote service or arbitrary URL.
        if (!/^\/audio\/(effects|ambient)\/[a-z0-9/-]+\.(opus|mp3)$/.test(url)) continue
        try {
          const controller = new AbortController(); requests.add(controller)
          let response: Response, data: ArrayBuffer
          try { response = await fetch(url, { signal: controller.signal }); data = await response.arrayBuffer() }
          finally { requests.delete(controller) }
          if (!response.ok) continue
          if (token !== generation || !allowed() || data.byteLength > (key === 'ambient' ? 1000000 : 40000)) return
          const buffer = await context!.decodeAudioData(data)
          if (token !== generation || !allowed()) return
          buffers.set(key, buffer); return buffer
        } catch { /* Try fallback; a missing effect uses original synthesis. */ }
      }
      if (token === generation && allowed()) failedAssets.add(key)
    })().finally(() => loading.delete(key))
    loading.set(key, task); return task
  }
  const playBuffer = (buffer: AudioBuffer, celebrate: boolean) => {
    if (!allowed() || !context || preferences.effectsVolume === 0) return false
    if (celebrate) stopEffects()
    if (voices.size >= 3) return false
    const voice = context.createBufferSource(), gain = context.createGain()
    voice.buffer = buffer; gain.gain.value = preferences.effectsVolume
    voice.connect(gain); gain.connect(context.destination); voices.set(voice, gain)
    voice.onended = () => { voices.delete(voice); voice.disconnect(); gain.disconnect() }
    voice.start(); return true
  }
  const play = (event: SoundEvent) => {
    if (!allowed() || !context || preferences.effectsVolume === 0) return
    const now = env.now(), celebrate = isCelebration(event)
    if (now - (recent.get(event) ?? -Infinity) < (celebrate ? 1600 : 100) || !celebrate && now - lastTime < 55 || now - celebrationTime < (celebrate ? 1600 : 780)) return
    if (voices.size >= 3 && !celebrate) return
    // One event per action. Never queue stale moves behind loading or activation.
    recent.set(event, now); lastTime = now
    if (celebrate) celebrationTime = now
    const recipe = soundEvents[event].recipe, key = `recipe/${recipe}`
    try {
      if (!buffers.has(key)) {
        const data = synthesize(recipe, context.sampleRate), buffer = context.createBuffer(1, data.length, context.sampleRate)
        buffer.copyToChannel(data, 0); buffers.set(key, buffer)
      }
      const asset = effectAssets[event]
      if (asset) {
        const token = generation
        void load(event, asset).then(buffer => { if (token === generation && env.now() - now < 180) playBuffer(buffer ?? buffers.get(key)!, celebrate) }).catch(() => {})
      } else playBuffer(buffers.get(key)!, celebrate)
    } catch { /* Audio is supplementary: never interrupt a move. */ }
  }
  const activate = async () => {
    if (!preferences.enabled || preferences.muted || env.hidden()) return false
    if (activated && context?.state === 'running') return true
    const token = generation
    try {
      context ??= env.createContext()
      await context.resume()
      if (token !== generation || env.hidden() || !preferences.enabled || preferences.muted) return false
      activated = context.state === 'running'; unavailable = false; emit()
      return activated
    } catch { unavailable = true; activated = false; emit(); return false }
  }
  const preview = (event: SoundEvent) => {
    if (!allowed()) return
    stopEffects()
    recent.clear(); lastTime = -Infinity; celebrationTime = -Infinity
    play(event) // Explicit audition replaces the preceding sound; never stacks it.
  }
  const startAmbient = async () => {
    if (!ambientAsset || !allowed() || !context || preferences.ambientVolume === 0 || ambient) return
    const token = generation, buffer = await load('ambient', ambientAsset)
    if (!buffer || token !== generation || !allowed() || ambient) return
    ambient = context.createBufferSource(); ambientGain = context.createGain()
    ambient.buffer = buffer; ambient.loop = true; ambientGain.gain.value = preferences.ambientVolume
    ambient.connect(ambientGain); ambientGain.connect(context.destination); ambient.start()
  }
  return {
    subscribe: (listener: () => void) => { listeners.add(listener); return () => { listeners.delete(listener) } },
    getSnapshot: () => snapshot,
    update, activate, play, preview, suspend, startAmbient,
    dispose: () => { suspend(); buffers.clear(); loading.clear(); failedAssets.clear(); void context?.close().catch(() => {}); context = undefined },
    inspect: () => ({ state: context?.state ?? 'uncreated', voices: voices.size, buffers: buffers.size, activated }),
  }
}

export const audio = createAudioService({
  createContext: () => new AudioContext(),
  read: () => typeof window === 'undefined' ? null : localStorage.getItem(AUDIO_KEY),
  write: value => localStorage.setItem(AUDIO_KEY, value),
  hidden: () => typeof document === 'undefined' || document.hidden,
  now: () => performance.now(),
})

export const installAudioLifecycle = () => {
  const gesture = (event: Event) => { if (event.isTrusted) void audio.activate().then(ok => { if (ok) void audio.startAmbient() }) }
  const hide = () => { if (document.hidden) audio.suspend() }
  const storage = (event: StorageEvent) => { if (event.key === AUDIO_KEY || event.key === null) audio.update(parseAudioPreferences(event.newValue)) }
  document.addEventListener('pointerdown', gesture, true); document.addEventListener('keydown', gesture, true)
  document.addEventListener('visibilitychange', hide); window.addEventListener('pagehide', audio.suspend); window.addEventListener('storage', storage)
  return () => {
    document.removeEventListener('pointerdown', gesture, true); document.removeEventListener('keydown', gesture, true)
    document.removeEventListener('visibilitychange', hide); window.removeEventListener('pagehide', audio.suspend); window.removeEventListener('storage', storage)
    audio.dispose()
  }
}
