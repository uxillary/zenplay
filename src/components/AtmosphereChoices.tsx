import { useSyncExternalStore } from 'react'
import { audio } from '../audio/service'
import { atmospheres, type AtmosphereId } from '../audio/atmospheres'
import { GameIcon } from './GameIcon'

export const AtmosphereChoices = () => {
  const state = useSyncExternalStore(audio.subscribe, audio.getSnapshot, audio.getSnapshot)
  const select = (id: AtmosphereId) => {
    audio.update(id === 'off' ? { atmosphere: id } : { atmosphere: id, enabled: true, muted: false })
    if (id !== 'off') void audio.activate().then(ok => { if (ok) void audio.startAmbient(state.atmosphere === id && state.ambientStatus === 'unavailable') })
  }
  const name = atmospheres.find(item => item.id === state.atmosphere)?.name
  const status = state.atmosphere === 'off' ? 'Off' : state.ambientStatus === 'loading' ? `Opening ${name}…` : state.ambientStatus === 'playing' ? `Playing ${name}` : state.ambientStatus === 'unavailable' ? 'Atmosphere unavailable. Select it to retry.' : state.muted ? 'Muted' : state.ambientVolume === 0 ? 'Ambient volume is zero' : 'Ready when sound resumes'
  return <fieldset className="zen-atmospheres">
    <legend>Atmosphere</legend>
    <div className="zen-atmospheres__choices">
      <button type="button" aria-pressed={state.atmosphere === 'off'} onClick={() => select('off')} className="zen-atmosphere" data-atmosphere="off">
        <span className="zen-atmosphere__off" aria-hidden="true"><GameIcon name="muted" /></span>
        <span className="zen-atmosphere__name">Off</span><span className="zen-atmosphere__state">{state.atmosphere === 'off' ? '✓ Selected' : '\u00a0'}</span>
      </button>
      {atmospheres.map(item => <button type="button" className="zen-atmosphere" key={item.id} data-atmosphere={item.id} aria-pressed={state.atmosphere === item.id} onClick={() => select(item.id)}>
        <img src={item.image} alt="" width="320" height="200" />
        <span className="zen-atmosphere__name">{item.name}</span><span className="zen-atmosphere__state">{state.atmosphere === item.id ? '✓ Selected' : '\u00a0'}</span>
      </button>)}
    </div>
    {state.atmosphere !== 'off' ? <label className="zen-audio-volume"><span>Ambient <output>{Math.round(state.ambientVolume * 100)}%</output></span><input aria-label="Ambient volume" type="range" min="0" max="100" step="5" value={Math.round(state.ambientVolume * 100)} onChange={event => { audio.update({ ambientVolume: Number(event.target.value) / 100 }); void audio.activate().then(ok => { if (ok) void audio.startAmbient() }) }} /></label> : null}
    <p className="zen-atmospheres__status" role="status" aria-live="polite">{status}</p>
  </fieldset>
}
