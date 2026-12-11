export const AUDIO_KEY = 'zenplay-audio-v1'
export type AudioPreferences = { enabled: boolean; muted: boolean; effectsVolume: number; ambientVolume: number }
export const defaultAudio: AudioPreferences = { enabled: false, muted: false, effectsVolume: .45, ambientVolume: .25 }
export const parseAudioPreferences = (raw: string | null): AudioPreferences => {
  try {
    const value = JSON.parse(raw ?? '{}')
    const volume = (v: unknown, fallback: number) => typeof v === 'number' && Number.isFinite(v) ? Math.max(0, Math.min(1, v)) : fallback
    return { enabled: value.enabled === true, muted: value.muted === true, effectsVolume: volume(value.effectsVolume, .45), ambientVolume: volume(value.ambientVolume, .25) }
  } catch { return { ...defaultAudio } }
}
