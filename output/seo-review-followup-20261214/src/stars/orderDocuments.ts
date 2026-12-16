import type { StarOrder } from './orderTypes'
import { liveStarPurchaseTerms, testStarPurchaseTerms } from '../../supabase/functions/_shared/profileStarTerms.ts'

export const starTermsDocument = (live: boolean) => live ? liveStarPurchaseTerms : testStarPurchaseTerms
export const starOrderDocument = (order: StarOrder, live: boolean) => order.confirmation_text || `${live ? '' : 'TEST ONLY — no real charge\n'}ZenPlay profile star order request
Reference: ${order.id}
Created: ${order.created_at}
Current verified payment status: ${order.status}
Quantity: ${order.amount_minor / 200} stars
Amount: GBP ${(order.amount_minor / 100).toFixed(2)}
Terms version: ${order.terms_version}
Terms SHA-256: ${order.terms_sha256}
A pending, failed, cancelled, refunded or disputed order is not active ownership.
Status can change after this copy is saved. Sign in online to check current ownership.

${order.terms_text}`
const escapeHtml = (value: string) => value.replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]!))
export const printableStarConfirmation = (text: string) => `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>ZenPlay purchase confirmation</title><style>body{font:16px/1.55 system-ui;max-width:50rem;margin:2rem auto;padding:1rem;color:#172c24}pre{white-space:pre-wrap;overflow-wrap:anywhere;font:inherit}@media print{body{margin:0;max-width:none;padding:0}}</style><h1>ZenPlay purchase confirmation</h1><pre>${escapeHtml(text)}</pre></html>`
export const printStarDocument = (text: string) => {
  const page=window.open('','_blank')
  if(!page)throw Error('Allow the printable confirmation window, or use Save confirmation instead.')
  page.opener=null
  page.document.open();page.document.write(printableStarConfirmation(text));page.document.close();page.focus();page.print()
}
export const saveStarDocument = (text: string, filename: string) => {
  const url = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' }))
  const link = document.createElement('a'); link.href = url; link.download = filename; link.click()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}
