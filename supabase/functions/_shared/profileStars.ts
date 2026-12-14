export const profileStarOffer = {
  id: 'profile_star_2_gbp', productId: 'profile-stars', name: 'One profile star',
  amountMinor: 200, currency: 'gbp', priceSecret: 'STRIPE_PRICE_PROFILE_STAR_2_GBP',
} as const
export { starTestTermsVersion as starTermsVersion } from './profileStarTerms.ts'

type StarPayment = { id: string; account_id: string | null; offer_id: string; amount_minor: number; currency: string; status: string; provider_livemode?: boolean; star_quantity?: number; refunded_minor?: number }
export const validStarQuantity = (value: unknown): value is number => typeof value === 'number' && Number.isSafeInteger(value) && value >= 1 && value <= 25
export const validStarAmount = (amount: number, quantity?: number) => validStarQuantity(quantity ?? 1) && amount === (quantity ?? 1) * 200
// Server-side projection over the complete account ledger, not its paginated history.
// Each £2 unit buys one star. Refunds remove rounded-up units; disputes block the order.
export const verifiedStarCount = (payments: readonly StarPayment[], accountId: string) => {
  const states = new Map<string, number>()
  for (const payment of payments) {
    if (payment.account_id !== accountId || payment.offer_id !== profileStarOffer.id || !payment.id) continue
    const active = ['paid', 'partially_refunded'].includes(payment.status) && validStarAmount(payment.amount_minor, payment.star_quantity) && payment.currency === 'GBP' && payment.provider_livemode === false
    const refund = payment.refunded_minor ?? (payment.status === 'partially_refunded' ? payment.amount_minor : 0)
    const count = active && Number.isSafeInteger(refund) && refund >= 0 ? Math.max(0, (payment.star_quantity ?? 1) - Math.ceil(refund / 200)) : 0
    states.set(payment.id, Math.min(states.get(payment.id) ?? count, count))
  }
  return [...states.values()].reduce((sum, count) => sum + count, 0)
}
