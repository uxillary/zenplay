// Semantic contracts survive replacement of the initial original synthesis recipes.
export const soundEvents = {
  'card-move': { label: 'Card movement', recipe: 'brush' },
  'card-turn': { label: 'Card turn', recipe: 'paper' },
  'tile-select': { label: 'Tile selection', recipe: 'tap' },
  match: { label: 'Matching pair', recipe: 'match' },
  'number-place': { label: 'Number placement', recipe: 'tap' },
  'word-found': { label: 'Word discovered', recipe: 'match' },
  'piece-move': { label: 'Piece movement', recipe: 'wood' },
  'quiz-correct': { label: 'Correct answer', recipe: 'match' },
  'quiz-incorrect': { label: 'Try another answer', recipe: 'paper' },
  complete: { label: 'Game completed', recipe: 'resolve' },
  achievement: { label: 'Emblem collected', recipe: 'resolve' },
  reward: { label: 'Accessory unlocked', recipe: 'resolve' },
} as const
export type SoundEvent = keyof typeof soundEvents
export type Recipe = typeof soundEvents[SoundEvent]['recipe']
export const isCelebration = (event: SoundEvent) => ['complete', 'achievement', 'reward'].includes(event)

// Optional owner-produced replacements. Keep empty until individually reviewed.
// Delivery files must be under /audio/effects/<pack>/; never save paths in games.
export type AudioAsset = { opus: string; mp3: string }
export const effectAssets: Partial<Record<SoundEvent, AudioAsset>> = {}
export const ambientAsset: AudioAsset | null = null
