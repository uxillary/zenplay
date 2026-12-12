export const profileStarOffer = {
  id: 'profile_star_2_gbp', productId: 'profile-stars', name: 'One profile star',
  amountMinor: 200, currency: 'gbp', priceSecret: 'STRIPE_PRICE_PROFILE_STAR_2_GBP',
} as const
export const starTermsVersion = 'profile-stars-gbp2-local-20261212-v1'

type StarPayment = { id: string; account_id: string | null; offer_id: string; amount_minor: number; currency: string; status: string; provider_livemode?: boolean }
// Server-side projection over the complete account ledger, not its paginated history.
// One confirmed £2 payment buys one star. Any refund/dispute suspends that star only.
export const verifiedStarCount = (payments: readonly StarPayment[], accountId: string) => {
  const states = new Map<string, boolean>()
  for (const payment of payments) {
    if (payment.account_id !== accountId || payment.offer_id !== profileStarOffer.id || !payment.id) continue
    const active = payment.status === 'paid' && payment.amount_minor === 200 && payment.currency === 'GBP' && payment.provider_livemode === false
    states.set(payment.id, (states.get(payment.id) ?? true) && active)
  }
  return [...states.values()].filter(Boolean).length
}
