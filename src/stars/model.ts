export const starStages = [
  { id: 'amber', name: 'Amber', minimum: 1 },
  { id: 'rose-quartz', name: 'Rose Quartz', minimum: 2 },
  { id: 'peridot', name: 'Peridot', minimum: 3 },
  { id: 'aquamarine', name: 'Aquamarine', minimum: 4 },
  { id: 'emerald', name: 'Emerald', minimum: 5 },
  { id: 'garnet', name: 'Garnet', minimum: 6 },
  { id: 'opal', name: 'Opal', minimum: 8 },
  { id: 'nova', name: 'Nova', minimum: 10 },
  { id: 'moonstone', name: 'Moonstone', minimum: 12 },
  { id: 'amethyst', name: 'Amethyst', minimum: 15 },
  { id: 'sapphire', name: 'Sapphire', minimum: 18 },
  { id: 'tourmaline', name: 'Tourmaline', minimum: 22 },
  { id: 'aurora', name: 'Aurora', minimum: 26 },
  { id: 'solstice', name: 'Solstice', minimum: 30 },
  { id: 'starlight', name: 'Starlight', minimum: 35 },
  { id: 'eclipse', name: 'Eclipse', minimum: 40 },
  { id: 'nebula', name: 'Nebula', minimum: 50 },
  { id: 'supernova', name: 'Supernova', minimum: 60 },
  { id: 'polaris', name: 'Polaris', minimum: 75 },
  { id: 'celestial', name: 'Celestial', minimum: 100 },
] as const
export type StarStage = typeof starStages[number]
export const starStage = (count: number): StarStage | null => Number.isSafeInteger(count) && count > 0
  ? [...starStages].reverse().find(stage => count >= stage.minimum) ?? null : null
export const starVisibilityKey = (accountId: string) => `zenplay-profile-star-visible/${accountId}`
export const validStarCount = (count: unknown): count is number => typeof count === 'number' && Number.isSafeInteger(count) && count >= 0
export const nextStarStage = (count: number): StarStage | null => validStarCount(count) ? starStages.find(stage => stage.minimum > count) ?? null : null
export const starPrice = (count: number) => new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'GBP', maximumFractionDigits: 0 }).format(count * 2)
