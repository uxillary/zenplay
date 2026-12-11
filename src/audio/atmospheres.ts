import type { AudioAsset } from './catalogue.ts'

// UI/audio descriptors only. Extend this list for individually reviewed deliveries.
export const atmospheres = [
  { id: 'rainy-afternoon', name: 'Rainy Afternoon', duration: 30, image: '/atmospheres/rainy-afternoon.svg', asset: { opus: '/audio/ambient/quiet-places/rainy-afternoon-v1.opus', mp3: '/audio/ambient/quiet-places/rainy-afternoon-v1.mp3' } },
  { id: 'midnight', name: 'Midnight', duration: 30, image: '/atmospheres/midnight.svg', asset: { opus: '/audio/ambient/quiet-places/midnight-v1.opus', mp3: '/audio/ambient/quiet-places/midnight-v1.mp3' } },
] as const satisfies readonly { id: string; name: string; duration: number; image: string; asset: AudioAsset }[]
export type AtmosphereId = 'off' | typeof atmospheres[number]['id']
export const isAtmosphereId = (value: unknown): value is AtmosphereId => value === 'off' || atmospheres.some(item => item.id === value)
