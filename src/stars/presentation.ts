import { nextStarStage, starStage, starStages, validStarCount, type StarStage } from './model.ts'

export const starStories: Record<StarStage['id'], string> = {
  amber: 'A warm little beginning.', 'rose-quartz': 'A soft blush for your quiet corner.',
  peridot: 'A little brightness, fresh as a new leaf.', aquamarine: 'A clear blue moment of calm.',
  emerald: 'A small treasure with a garden heart.', garnet: 'A warm glow with a little depth.',
  opal: 'A different shimmer from every angle.', nova: 'A bright little burst of personality.',
  moonstone: 'A quiet shimmer for your corner.', amethyst: 'A touch of violet, entirely your own.',
  sapphire: 'Deep blue for a familiar favourite.', tourmaline: 'A playful meeting of colours.',
  aurora: 'A little colour after dark.', solstice: 'A golden pause in a busy day.',
  starlight: 'A small light to come home to.', eclipse: 'A dark jewel with a luminous edge.',
  nebula: 'A pocket of colour from a distant sky.', supernova: 'A joyful spark of warmth and light.',
  polaris: 'A steady light in your games room.', celestial: 'A whole little sky, made yours.',
}
export const starSettings = [
  { id: 'classic', name: 'Classic green', minimum: 0, paper: '#173e33', trim: '#d6b56d' },
  { id: 'honey', name: 'Honey oak', minimum: 5, paper: '#59402b', trim: '#edc788' },
  { id: 'velvet', name: 'Midnight velvet', minimum: 15, paper: '#29243e', trim: '#d1b9df' },
  { id: 'glass', name: 'Northern glass', minimum: 35, paper: '#1c464b', trim: '#9bd7ce' },
  { id: 'celestial', name: 'Celestial inlay', minimum: 100, paper: '#253650', trim: '#e6d5a4' },
] as const
export type StarSetting = typeof starSettings[number]
export const settingById = (id: string | null | undefined): StarSetting => starSettings.find(setting => setting.id === id) ?? starSettings[0]
export const ownedStarSetting = (count: number, id: string | null | undefined): StarSetting => {
  const setting = settingById(id)
  return validStarCount(count) && count >= setting.minimum ? setting : starSettings[0]
}
export const favouriteStars = (count: number, ids: readonly string[]) => validStarCount(count)
  ? [...new Set(ids)].flatMap(id => starStages.filter(stage => stage.id === id && stage.minimum <= count)).slice(0, 3) : []
export const lightMarks = (count: number) => {
  const current = starStage(count), next = nextStarStage(count)
  // Main forms remain the landmarks; each intervening star adds one visible mark.
  return { filled: current && next ? count - current.minimum : 0, slots: current && next ? next.minimum - current.minimum - 1 : 0, next }
}
export const chapterComplete = (count: number, chapter: number) => validStarCount(count) && Number.isInteger(chapter) && chapter >= 0 && chapter < 4 && count >= starStages[chapter * 5 + 4].minimum
export const chapterDescriptions = ['Warm beginnings and garden colours.', 'Rich gems and quiet moonlight.', 'Colour, twilight and northern light.', 'Your own little corner of the cosmos.']
