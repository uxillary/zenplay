import { nextStarStage, starStage, starStages, validStarCount, type StarStage } from './model.ts'
import { settingById } from './presentation.ts'
import { parseSavedLooks, type SavedStarLook } from './lookbook.ts'

export const starChapters = ['First light', 'Jewel box', 'Northern skies', 'Deep cosmos'] as const
export const starAccent = (stage: StarStage | null) => stage ? [
  '#e6b854', '#e4a9bc', '#b7d37e', '#80c9d4', '#66b59b', '#d1889a', '#d2c4a9', '#e8c775', '#bdc5e1', '#c5a4e1',
  '#91aee9', '#cfa4cd', '#91cfbd', '#e2b490', '#d7c58f', '#b5abd1', '#b2a4d7', '#e5ac98', '#c6d6ed', '#dfd2a1',
][starStages.indexOf(stage)] : undefined
export type StarPreferences = { worn: string | null; goal: string | null; accent: boolean; setting: string; favourites: string[]; shelf: boolean; looks: SavedStarLook[] }
export const defaultStarPreferences: StarPreferences = { worn: null, goal: null, accent: true, setting: 'classic', favourites: [], shelf: false, looks: [] }
export const starPreferenceKey = (account: string, mode: string) => `zenplay-star-collection/${mode}/${account}`
export const parseStarPreferences = (value: string | null): StarPreferences => {
  try {
    const data = JSON.parse(value ?? '{}')
    const known = (id: unknown) => starStages.some(stage => stage.id === id) ? id as string : null
    return { worn: known(data.worn), goal: known(data.goal), accent: data.accent !== false,
      setting: settingById(data.setting).id, shelf: data.shelf === true, looks: parseSavedLooks(data.looks),
      favourites: Array.isArray(data.favourites) ? [...new Set(data.favourites.map(known).filter((id: string | null): id is string => !!id))].slice(0, 3) as string[] : [] }
  } catch { return { ...defaultStarPreferences } }
}
// Preferences choose an appearance; fresh verified quantity alone grants it.
export const wornStar = (count: number, preference: string | null) =>
  validStarCount(count) ? starStages.find(stage => stage.id === preference && stage.minimum <= count) ?? starStage(count) : null
export const goalStar = (count: number, preference: string | null) =>
  validStarCount(count) ? starStages.find(stage => stage.id === preference && stage.minimum > count) ?? nextStarStage(count) : null
export const starProgress = (count: number, goal: StarStage) => {
  return { gained: validStarCount(count) ? Math.min(count, goal.minimum) : 0, total: goal.minimum }
}
export type PurchaseReveal = { payment: string; quantity: number; before: number; stage: StarStage; unlocked: boolean }
export const purchaseReveal = (count: number, before: number, quantity: number, payment: string): PurchaseReveal | null => {
  if (!validStarCount(count) || !validStarCount(before) || !Number.isSafeInteger(quantity) || quantity < 1 || quantity > 25 || !Number.isSafeInteger(before + quantity) || count < before + quantity) return null
  // Concurrent verified additions must not be attributed to this receipt.
  const stage = starStage(before + quantity)
  if (!stage) return null
  return { payment, quantity, before, stage, unlocked: stage.minimum > before }
}
