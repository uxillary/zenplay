import { getBrowserSupabaseClient } from '../lib/supabaseAccountService'
import type { PurchasedEntitlement, SupportChoice } from './catalogue'
import type { PaymentEligibility } from '../../supabase/functions/_shared/paymentEligibility'
import type { PaymentOfferId } from '../../supabase/functions/_shared/supportOffers'

export type PaymentSummary = { id: string; offer_id?: string; amount_minor: number; currency: string; status: string; created_at: string; checkout_session_id: string | null }
export type CommerceSnapshot = { payments: PaymentSummary[]; entitlements: PurchasedEntitlement[]; starCount?: number }
export const checkoutDestination = (value: unknown): string => {
  if (typeof value !== 'string') throw Error('Checkout is unavailable. Please try again later.')
  const url = new URL(value)
  if (url.protocol !== 'https:' || url.hostname !== 'checkout.stripe.com' || url.username || url.password || url.port) throw Error('Checkout is unavailable. Please try again later.')
  return url.href
}
const invoke = async (name: string, body: object) => {
  const client = getBrowserSupabaseClient()
  if (!client || !navigator.onLine) throw Error('Connect online and sign in through Profile to continue. Your free games remain available.')
  const { data, error } = await client.functions.invoke(name, { body })
  if (error) throw Error('Payment services are unavailable. No payment has been confirmed here. Please try again later.')
  return data
}
export const readCommerce = async (): Promise<CommerceSnapshot> => invoke('read-commerce', {})
export const startCosmeticCheckout = async (offerId: PaymentOfferId, eligibility: PaymentEligibility, purchaseConsent?: { version: string; immediateDelivery: boolean }) => {
  const data = await invoke('create-support-checkout', { offerId, eligibility, ...(purchaseConsent ? { purchaseConsent } : {}) })
  const destination = checkoutDestination(data?.checkoutUrl)
  // Only the explicit development loopback harness substitutes a local demo page.
  // Production builds eliminate this branch; it cannot grant payment/ownership state.
  if (import.meta.env.DEV && import.meta.env.VITE_COMMERCE_SIMULATION === 'loopback' && ['127.0.0.1', 'localhost'].includes(location.hostname)) {
    return `/__commerce-preview/checkout?session=${encodeURIComponent(new URL(destination).pathname.split('/').at(-1)!)}`
  }
  return destination
}
export const startSupportCheckout = (offerId: SupportChoice, eligibility: PaymentEligibility) => startCosmeticCheckout(offerId, eligibility)
