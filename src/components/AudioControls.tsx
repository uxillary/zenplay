import { useSyncExternalStore } from 'react'
import { audio } from '../audio/service'
import { GameIcon } from './GameIcon'

export const AudioControls = () => {
  const state = useSyncExternalStore(audio.subscribe, audio.getSnapshot, audio.getSnapshot)
  const on = state.enabled && !state.muted
  const preview = async () => { if (await audio.activate()) { audio.preview('card-move'); void audio.startAmbient() } }
  return <section className="zen-audio-controls space-y-3 border-t border-zinc-400/70 pt-4" aria-label="Sound">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h2 className="text-xl font-semibold">Sound</h2>
      <button type="button" className="zen-game-button" aria-label={on ? 'Mute sound' : 'Enable sound'} aria-pressed={on} onClick={() => {
        audio.update(on ? { muted: true } : { enabled: true, muted: false }); if (!on) void preview()
      }}><GameIcon name={on ? 'sound' : 'muted'} /><span>Sound {on ? 'on' : 'off'}</span></button>
    </div>
    <label className="zen-audio-volume"><span>Effects <output>{Math.round(state.effectsVolume * 100)}%</output></span><input aria-label="Effects volume" type="range" min="0" max="100" step="5" value={Math.round(state.effectsVolume * 100)} onChange={event => { audio.update({ effectsVolume: Number(event.target.value) / 100 }) }} onPointerUp={() => { void preview() }} onKeyUp={event => { if (event.key.startsWith('Arrow') || ['Home', 'End', 'PageUp', 'PageDown'].includes(event.key)) void preview() }} /></label>
    {state.ambientAvailable ? <label className="zen-audio-volume"><span>Ambient <output>{Math.round(state.ambientVolume * 100)}%</output></span><input aria-label="Ambient volume" type="range" min="0" max="100" step="5" value={Math.round(state.ambientVolume * 100)} onChange={event => { audio.update({ ambientVolume: Number(event.target.value) / 100 }); void preview() }} /></label> : null}
    <button type="button" className="zen-game-button" disabled={!on || state.effectsVolume === 0} onClick={() => { void preview() }}>Preview sound</button>
    {state.unavailable ? <p role="status">Sound is unavailable. You can keep playing.</p> : null}
  </section>
}
