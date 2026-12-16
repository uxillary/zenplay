import { starStages } from '../stars/model.ts'

export const bonusCollections = [
  { id: 'collection-english-garden', name: 'English Garden', detail: 'Botanical card back, playing table and profile frame.', kind: 'garden' },
  { id: 'profile-meadow', name: 'Meadow', detail: 'A leafy frame for your profile.', kind: 'meadow' },
] as const
export const unlockedForms = (count: number) => starStages.filter(stage => count >= stage.minimum)

export type ShowcaseSettings = { displayName: string; showStars: boolean; showCollections: boolean; wornStar: string | null }
export type PublicShowcase = { slug: string; displayName: string; starForm: string | null; collectionIds: string[] }
export const showcaseConsentVersion = '2026-12-14-v1'
export const validShowcaseSlug = (value: unknown): value is string => typeof value === 'string' && /^[a-f0-9]{24}$/.test(value)
export const validateShowcaseSettings = (input: unknown): ShowcaseSettings | null => {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return null
  const value = input as Record<string, unknown>
  if (Object.keys(value).some(key => !['displayName', 'showStars', 'showCollections', 'wornStar'].includes(key))) return null
  if (typeof value.displayName !== 'string' || [...value.displayName.trim()].length < 2 || [...value.displayName.trim()].length > 32 || /[<>]/.test(value.displayName)
    || [...value.displayName].some(character => { const code = character.codePointAt(0)!; return code < 32 || code >= 127 && code <= 159 })) return null
  if (typeof value.showStars !== 'boolean' || typeof value.showCollections !== 'boolean') return null
  if (value.wornStar !== null && !starStages.some(stage => stage.id === value.wornStar)) return null
  return { displayName: value.displayName.trim(), showStars: value.showStars, showCollections: value.showCollections, wornStar: value.wornStar as string | null }
}

// A public response is deliberately smaller than a commerce/account snapshot.
export const publicCollection = (slug: string, settings: ShowcaseSettings, liveStarCount: number, liveProductIds: readonly string[]): PublicShowcase => {
  const forms = Number.isSafeInteger(liveStarCount) && liveStarCount >= 0 ? unlockedForms(liveStarCount) : []
  const selected = forms.find(stage => stage.id === settings.wornStar) ?? forms.at(-1)
  return { slug, displayName: settings.displayName, starForm: settings.showStars ? selected?.id ?? null : null,
    collectionIds: settings.showCollections ? bonusCollections.filter(item => liveProductIds.includes(item.id)).map(item => item.id) : [] }
}
