import type { Recipe } from './catalogue.ts'

export const recipeDuration = (recipe: Recipe) => recipe === 'resolve' ? .72 : recipe === 'match' ? .32 : recipe === 'brush' ? .14 : .09

// Original deterministic paper/wood textures and soft damped partials. No samples.
// Lazy PCM generation only: no AudioContext, decoding or work at module import.
export const synthesize = (recipe: Recipe, sampleRate: number): Float32Array<ArrayBuffer> => {
  const duration = recipeDuration(recipe), samples = new Float32Array(Math.ceil(duration * sampleRate))
  let seed = 173, smooth = 0
  const base = recipe === 'wood' ? 220 : recipe === 'tap' ? 330 : 392
  for (let i = 0; i < samples.length; i++) {
    const t = i / sampleRate
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    smooth += ((seed / 2147483648 - 1) - smooth) * .12
    const envelope = Math.min(1, t / .008) * Math.pow(1 - t / duration, 3)
    const noise = smooth * (recipe === 'brush' || recipe === 'paper' ? .7 : .08)
    let tone = Math.sin(2 * Math.PI * base * t) * .19 * Math.exp(-t * 12)
    if (recipe === 'match' || recipe === 'resolve') {
      tone = [392, 490, 588].reduce((sum, hz, n) => sum + Math.sin(2 * Math.PI * hz * t) * .09 * Math.exp(-t * (5 + n)), 0)
    }
    samples[i] = envelope * (tone + noise)
  }
  return samples
}
