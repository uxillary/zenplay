import { gardenReceiptPayload, signGardenReceipt } from './gardenReceipt.ts'
export const createGardenReceiptSigner = (mode: string | undefined, kid: string | undefined, privateJson: string | undefined) =>
  async (accountId: string, entitlements: unknown[]): Promise<string | null> => {
    if (mode !== 'test' || !kid || !privateJson) return null
    try {
      const rows = entitlements.filter((item): item is { productId: string; paymentId: string } => !!item && typeof item === 'object' && typeof (item as { productId?: unknown }).productId === 'string' && typeof (item as { paymentId?: unknown }).paymentId === 'string')
      return await signGardenReceipt(gardenReceiptPayload(accountId, rows, Date.now()), kid, JSON.parse(privateJson) as JsonWebKey)
    } catch { return null } // Optional signing must not block ordinary payment/account reads.
  }
