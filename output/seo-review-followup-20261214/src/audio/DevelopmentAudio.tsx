import { useEffect } from 'react'
import { AudioControls } from '../components/AudioControls'
import { soundEvents, type SoundEvent } from './catalogue'
import { audio, installAudioLifecycle } from './service'

export const DevelopmentAudio = () => {
  useEffect(installAudioLifecycle, [])
  return <main className="mx-auto max-w-xl space-y-4 p-4">
    <h1 className="text-2xl">Sound audition · development only</h1>
    <p>Choose an atmosphere, or enable sound to audition the accepted gameplay effects.</p>
    <AudioControls />
    <div className="grid grid-cols-2 gap-2">{(Object.keys(soundEvents) as SoundEvent[]).map(event => <button type="button" className="zen-game-button" data-sound-event={event} key={event} onClick={async () => { if (await audio.activate()) audio.preview(event) }}><span className="block">{soundEvents[event].label}</span><small className="block font-normal">{event}</small></button>)}</div>
    <a href="/">Back to Games</a>
  </main>
}
