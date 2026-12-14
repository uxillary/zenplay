import { starStages, validStarCount } from './model.ts'
import { starSettings } from './presentation.ts'

export const lookSlots = ['look-1', 'look-2', 'look-3'] as const
export type SavedStarLook = { id: string; name: string; stage: string | null; setting: string; accent: boolean }
export type StarLookDraft = Pick<SavedStarLook, 'stage' | 'setting' | 'accent'>
export const lookName = (value: string) => Array.from(value.replace(/\p{Cc}/gu, ' ').replace(/\s+/g, ' ').trim()).slice(0, 24).join('')
export const parseSavedLooks = (value: unknown): SavedStarLook[] => {
  if (!Array.isArray(value)) return []
  const result: SavedStarLook[] = []
  for (const item of value) {
    if (!item || typeof item !== 'object' || !lookSlots.some(id => id === item.id) || result.some(look => look.id === item.id)
      || typeof item.name !== 'string' || !lookName(item.name)
      || (item.stage !== null && !starStages.some(stage => stage.id === item.stage)) || !starSettings.some(setting => setting.id === item.setting)) continue
    result.push({ id: item.id, name: lookName(item.name), stage: item.stage, setting: item.setting, accent: item.accent !== false })
  }
  return result.slice(0, 3)
}
export const lookMinimum = (look: StarLookDraft) => {
  const stage = look.stage === null ? null : starStages.find(stage => stage.id === look.stage)
  const setting = starSettings.find(setting => setting.id === look.setting)
  if (!setting || (look.stage !== null && !stage)) return Infinity
  return Math.max(stage?.minimum ?? 0, setting.minimum)
}
export const lookAvailable = (count: number, look: StarLookDraft) => validStarCount(count) && count >= lookMinimum(look)
export const createSavedLook = (count: number, id: string, name: string, draft: StarLookDraft): SavedStarLook | null => {
  if (!lookSlots.some(slot => slot === id) || !lookAvailable(count, draft)) return null
  const fallback = starStages.find(stage => stage.id === draft.stage)?.name ?? 'Quiet profile'
  return { id, name: lookName(name) || fallback, ...draft }
}
export type StarGalleryView = 'all' | 'unlocked' | 'favourites'
export const galleryForms = (count: number, chapter: number | null, view: StarGalleryView, favourites: readonly string[]) => starStages.filter((stage, index) =>
  (chapter === null || Math.floor(index / 5) === chapter)
  && (view === 'all' || (validStarCount(count) && stage.minimum <= count && (view !== 'favourites' || favourites.includes(stage.id)))))
