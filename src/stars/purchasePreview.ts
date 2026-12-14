import { starStage, starStages, validStarCount } from './model.ts'
import { lightMarks, starSettings } from './presentation.ts'

// Display-only arithmetic. Nothing here creates an order or grants ownership.
export const starPurchasePreview = (count: number, quantity: number) => {
  if (!validStarCount(count) || !Number.isSafeInteger(quantity) || quantity < 1 || quantity > 25 || !Number.isSafeInteger(count + quantity)) return null
  const after = count + quantity
  const beforeForm = starStage(count), afterForm = starStage(after)
  const beforeMarks = lightMarks(count), afterMarks = lightMarks(after)
  return {
    before: count, after, quantity,
    forms: starStages.filter(stage => stage.minimum > count && stage.minimum <= after),
    settings: starSettings.filter(setting => setting.minimum > count && setting.minimum <= after),
    marksAdded: beforeForm?.id === afterForm?.id ? Math.max(0, afterMarks.filled - beforeMarks.filled) : 0,
    countOnly: Math.max(0, after - Math.max(count, 100)),
  }
}

export const readStarPreview = (search: string) => {
  const id = new URLSearchParams(search).get('star_preview')
  return starStages.find(stage => stage.id === id)?.id ?? null
}

export const reorderFavourite = (ids: readonly string[], id: string, direction: -1 | 1) => {
  const index = ids.indexOf(id), next = index + direction
  if (index < 0 || next < 0 || next >= ids.length) return [...ids]
  const reordered = [...ids]
  ;[reordered[index], reordered[next]] = [reordered[next], reordered[index]]
  return reordered
}
