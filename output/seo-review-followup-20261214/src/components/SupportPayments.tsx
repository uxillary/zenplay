import { useCallback, useEffect, useRef, useState } from 'react'
import { shouldHandleLinkClick } from '../app/navigation'
import { accountService } from '../sync/browser'
import { readCommerce, startSupportCheckout, type CommerceSnapshot } from '../commerce/browser'
import { supportChoices, type SupportChoice } from '../commerce/catalogue'
import './support-payments.css'
import { CardFan } from './GameArtwork'
import { paymentEligibilityVersion } from '../../supabase/functions/_shared/paymentEligibility'

const statusLabel: Record<string, string> = { initiated: 'Awaiting confirmation', paid: 'Payment confirmed', failed: 'Payment failed', cancelled: 'Payment not collected', refunded: 'Refunded', partially_refunded: 'Partially refunded', disputed: 'Under review', dispute_lost: 'Payment reversed' }
export const SupportZenPlayPanel = ({ onBack }: { onBack: () => void }) => {
  const [offer, setOffer] = useState<SupportChoice>('support_5_gbp')
  const [snapshot, setSnapshot] = useState<CommerceSnapshot | null>(null)
  const [user, setUser] = useState<string | null>(null)
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const [adultPayer, setAdultPayer] = useState(false)
  const [ukResident, setUkResident] = useState(false)
  const generation = useRef(0), currentUser = useRef<string | null>(null)
  const enabled = import.meta.env.VITE_SUPPORT_CHECKOUT_MODE === 'test'
  const simulation = import.meta.env.DEV && import.meta.env.VITE_COMMERCE_SIMULATION === 'loopback'
  const contact = import.meta.env.VITE_PAYMENT_SUPPORT_EMAIL as string | undefined
  const supportEmail = contact && /^[^\s@?&#]+@[^\s@?&#]+\.[^\s@?&#]+$/.test(contact) ? contact : null
  const seller = import.meta.env.VITE_PAYMENT_SELLER_NAME as string | undefined
  const returned = new URLSearchParams(window.location.search).get('checkout')
  const sessionId = new URLSearchParams(window.location.search).get('session_id')
  const restore = useCallback(async () => {
    const version = ++generation.current
    setSnapshot(null); setMessage('Checking your account…')
    try {
      const data = await readCommerce()
      if (version !== generation.current) return
      setSnapshot(data); setMessage(data.entitlements.length ? 'Purchased appearances restored from your account.' : 'Account checked. No purchased appearances to restore.')
    } catch (error) { if (version === generation.current) setMessage((error as Error).message) }
  }, [])
  useEffect(() => {
    let active = true, changed = false
    const invalidate = () => { generation.current += 1 }
    const update = (id: string | null) => { if (!active || id && id === currentUser.current) return; ++generation.current; currentUser.current = id; setUser(id); setSnapshot(null); setMessage(''); setBusy(false); setAdultPayer(false); setUkResident(false); if (id && navigator.onLine) void restore() }
    const unsubscribe = accountService.subscribeToAuthChanges(account => { changed = true; update(account?.id ?? null) })
    void Promise.resolve().then(() => accountService.configured ? accountService.getCurrentUser() : null).then(account => { if (!changed) update(account?.id ?? null) }).catch(() => {})
    const offline = () => { ++generation.current; setSnapshot(null); setMessage('You’re offline. Reconnect to verify payments or restore purchases. Free and earned collections remain available.') }
    const online = () => { if (currentUser.current) void restore() }
    window.addEventListener('offline', offline); window.addEventListener('online', online)
    return () => { active = false; invalidate(); unsubscribe(); window.removeEventListener('offline', offline); window.removeEventListener('online', online) }
  }, [restore])
  const selectedPayment = sessionId ? snapshot?.payments.find(payment => payment.checkout_session_id === sessionId) : null
  const checkout = async () => {
    if (busy || !enabled || !user || !adultPayer || !ukResident) return
    const version = generation.current
    setBusy(true); setMessage('Opening secure test checkout…')
    try { const url = await startSupportCheckout(offer, { policyVersion: paymentEligibilityVersion, adultPayer, residenceCountry: ukResident ? 'GB' : '', paymentAuthorised: adultPayer }); if (version === generation.current) window.location.assign(url) }
    catch (error) { if (version === generation.current) setMessage((error as Error).message) }
    finally { if (version === generation.current) setBusy(false) }
  }
  return <section className="zp-support" aria-labelledby="support-zenplay-title">
    <a href="/profile/" className="zen-game-button" onClick={event => { if (shouldHandleLinkClick(event)) { event.preventDefault(); onBack() } }}>← Profile</a>
    <header><p className="zp-eyebrow">A little support. More room to play.</p><h1 id="support-zenplay-title" data-screen-heading tabIndex={-1}>Keep a good thing going<span aria-hidden="true">.</span></h1><p>Eight games. Always ad-free. Enjoy them freely, with or without an account.</p></header>
    <div className="zp-support-layout"><div className="zp-support-art"><CardFan /></div>
      <section className="zp-support-choice" aria-label="One-time support"><p className="zp-eyebrow">Optional, one-time support</p><h2>Support ZenPlay</h2><div className="zp-support-amounts" role="group" aria-label="Support amount">{supportChoices.map(choice => <button key={choice.id} aria-pressed={offer === choice.id} onClick={() => setOffer(choice.id)}>£{choice.amount}</button>)}</div><p>No extras to unlock. Every game, hint and accessibility option stays free.</p><p className="zp-support-mode">{simulation ? 'Local simulation · no real money' : enabled ? 'Test checkout · no real money' : 'Preview · payments are not available'}</p>{enabled ? <fieldset className="zp-payment-eligibility" disabled={busy}><legend>Before you continue</legend><label><input id="payment-adult-payer" type="checkbox" checked={adultPayer} onChange={event => setAdultPayer(event.target.checked)} />I am 18 or over and authorised to use this payment method.</label><label><input id="payment-uk-resident" type="checkbox" checked={ukResident} onChange={event => setUkResident(event.target.checked)} />I live in the United Kingdom.</label><p>Your billing address must also be in the UK. A temporary bank authorisation may appear if the check fails.</p></fieldset> : <p>Payments, when available, are for UK residents aged 18 or over. Free play does not require a payment.</p>}<button className="zen-game-button" disabled={!enabled || !user || busy || !adultPayer || !ukResident} onClick={() => void checkout()}>{busy ? 'Opening…' : `Continue with £${supportChoices.find(choice => choice.id === offer)!.amount}${enabled ? ' · test' : ''}`}</button>{!user ? <p><a href="/profile/">Sign in through Profile</a> for optional payments and restoration. Play freely as a guest.</p> : null}</section></div>
    {returned === 'cancelled' ? <p role="status">You left checkout. No payment is confirmed by this return. You can carry on playing.</p> : returned === 'success' ? <p role="status">{selectedPayment ? statusLabel[selectedPayment.status] ?? 'Checking payment status' : 'Awaiting server confirmation. Returning from checkout does not confirm a payment. Use Check account to refresh.'}</p> : null}
    {message ? <p role="status">{message}</p> : null}
    <div className="zp-support-account"><h2>Your purchases</h2><button className="zen-game-button" disabled={!user || busy} onClick={() => void restore()}>Check account / restore purchases</button><p>Purchased collections are verified online with the same account. There are no premium collections for sale yet. Classic, Heritage and earned accessories remain yours to enjoy.</p>{snapshot?.payments.length ? <ul>{snapshot.payments.map(payment => <li key={payment.id}><strong>{new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'GBP' }).format(payment.amount_minor / 100)}</strong> · {statusLabel[payment.status] ?? 'Checking payment status'} · {new Date(payment.created_at).toLocaleDateString('en-GB')}<br /><small>Support reference: {payment.id}</small></li>)}</ul> : null}</div>
    <details><summary>Receipts, refunds and payment help</summary><p>Payments are commercial support, not charitable donations. Stripe hosts checkout; ZenPlay never handles your card details. A checkout return is not a receipt.</p>{seller ? <p>Seller: {seller}</p> : null}{supportEmail ? <p>Payment help and refund enquiries: <a href={`mailto:${supportEmail}`}>{supportEmail}</a>. Include your support reference; never email card details.</p> : <p>The seller’s payment support address is awaiting owner configuration.</p>}<p>Receipt delivery and refund terms must be confirmed before payments open. This preview cannot take real payments. Keep your Stripe receipt and support reference for any future payment enquiry.</p><p>Free and earned appearances work offline. Purchased appearances require an online account check in this foundation; signing out or resetting local progression cannot transfer or prove a purchase.</p></details>
  </section>
}
