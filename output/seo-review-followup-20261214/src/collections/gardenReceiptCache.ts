import { verifyGardenReceipt, type GardenPublicKeys, type GardenReceipt } from '../../supabase/functions/_shared/gardenReceipt.ts'
export type ReceiptStore = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>
const key = (id: string) => `zenplay-garden-receipt/${id}`
const mark = (id: string) => `zenplay-garden-check/${id}`
export const rememberedGardenAccountKey = 'zenplay-garden-remembered-account'
const watermark = (store: ReceiptStore, id: string) => {
  try {
    const value = JSON.parse(store.getItem(mark(id)) ?? 'null') as { issuedAt: number; owned: boolean; clock: number } | null
    return value && Number.isSafeInteger(value.issuedAt) && Number.isFinite(value.clock) && typeof value.owned === 'boolean' ? value : null
  } catch { return null }
}
export const clearGardenReceipt = (store: ReceiptStore, id: string) => {
  try { store.removeItem(key(id)); if (store.getItem(rememberedGardenAccountKey) === id) store.removeItem(rememberedGardenAccountKey) } catch { /* In-memory permission is cleared independently. */ }
}
export const loadGardenReceipt = async (store: ReceiptStore, id: string, keys: GardenPublicKeys, now: number): Promise<GardenReceipt | null> => {
  try {
    const receipt = await verifyGardenReceipt(store.getItem(key(id)), id, keys, now), last = watermark(store, id)
    if (!receipt || !last || receipt.issuedAt < last.issuedAt || receipt.issuedAt === last.issuedAt && last.owned === false && receipt.owned || now < last.clock - 5 * 60 * 1000) return null
    store.setItem(mark(id), JSON.stringify({ ...last, clock: Math.max(now, last.clock) }))
    return receipt
  } catch { return null }
}
export const cacheGardenReceipt = async (store: ReceiptStore, id: string, token: unknown, keys: GardenPublicKeys, now: number, isCurrent = () => true): Promise<GardenReceipt | null> => {
  const receipt = await verifyGardenReceipt(token, id, keys, now)
  if (!receipt || !isCurrent()) return null
  try {
    const last = watermark(store, id)
    if (last && (receipt.issuedAt < last.issuedAt || receipt.issuedAt === last.issuedAt && last.owned === false && receipt.owned)) return null
    store.setItem(mark(id), JSON.stringify({ issuedAt: receipt.issuedAt, owned: receipt.owned, clock: Math.max(now, last?.clock ?? 0) }))
    store.setItem(key(id), token as string)
    store.setItem(rememberedGardenAccountKey, id)
    return receipt
  } catch { return null }
}
