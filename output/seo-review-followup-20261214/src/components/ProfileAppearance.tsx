import { useProfileKeepsake } from '../stars/useProfileKeepsake'
import { AchievementEmblem } from './AchievementEmblem'
import { emblemName } from '../progression/presentation'
import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react'
import { accountService } from '../sync/browser'
import { readCommerce, startCosmeticCheckout, type CommerceSnapshot } from '../commerce/browser'
import { profileFrameOffer } from '../commerce/catalogue'
import { profileAppearanceKey, verifiedProfileFrame } from '../commerce/profileAppearance'
import { paymentEligibilityVersion } from '../../supabase/functions/_shared/paymentEligibility'
import { profileTermsVersion, profilePurchaseTerms } from '../../supabase/functions/_shared/profileTerms'
import './profile-appearance.css'
import { starAccent } from '../stars/collection'
import { StarBadge } from '../stars/StarBadge'
import { ProfileStars } from '../stars/ProfileStars'
import { starPilot, useProfileStars } from '../stars/useProfileStars'

// The public production build cannot expose the pilot, even with a browser flag.
const testMode = import.meta.env.DEV && import.meta.env.VITE_SUPPORT_CHECKOUT_MODE === 'test'
export const ProfileAppearance = ({ name, favouriteGame, completions = null, onEditProfile, hideIdentity = false }: { hideIdentity?: boolean; name?: string; favouriteGame?: string; completions?: number | null; onEditProfile?: () => void }) => {
  const stars = useProfileStars()
  const keepsake = useProfileKeepsake()
  const [account, setAccount] = useState<string | null>(null)
  const [verified, setVerified] = useState<{ account: string; snapshot: CommerceSnapshot } | null>(null)
  const [selection, setSelection] = useState<string | null>(null)
  const [message, setMessage] = useState('')
  const [adult, setAdult] = useState(false), [uk, setUk] = useState(false), [busy, setBusy] = useState(false)
  const [termsAccepted, setTermsAccepted] = useState(false)
  const current = useRef<string | null>(null), generation = useRef(0)
  const restore = useCallback(async () => {
    const id = current.current, version = ++generation.current
    if (!id || !navigator.onLine) { setVerified(null); setMessage('Connect online and sign in to verify your frame.'); return null }
    try {
      const snapshot = await readCommerce()
      if (version !== generation.current || current.current !== id || !navigator.onLine) return null
      setVerified({ account: id, snapshot })
      setMessage(snapshot.entitlements.some(item => item.productId === profileFrameOffer.productId) ? 'Meadow frame verified in your account.' : 'Account checked. No Meadow frame purchase confirmed.')
      return snapshot
    } catch { if (version === generation.current) { setVerified(null); setMessage('Unable to verify your frame. Reconnect and check your account.') } return null }
  }, [])
  useEffect(() => {
    if (!testMode) return
    let active = true, changed = false
    const invalidate = () => { ++generation.current; current.current = null }
    const update = (id: string | null) => {
      if (!active) return
      // Supabase can re-emit SIGNED_IN on focus without an account switch.
      if (id && id === current.current) { void restore(); return }
      ++generation.current; current.current = id; setAccount(id); setVerified(null); setBusy(false); setAdult(false); setUk(false); setTermsAccepted(false)
      try { setSelection(id ? localStorage.getItem(profileAppearanceKey(id)) : null) } catch { setSelection(null) }
      if (id) void restore()
      else setMessage('Sign in through Profile to try this test purchase.')
    }
    const unsubscribe = accountService.subscribeToAuthChanges(user => { changed = true; update(user?.id ?? null) })
    void accountService.getCurrentUser().then(user => { if (!changed) update(user?.id ?? null) }).catch(() => update(null))
    const offline = () => { ++generation.current; setVerified(null); setMessage('You’re offline. Your standard profile stays available; reconnect to verify Meadow.') }
    const refresh = () => { if (current.current && document.visibilityState === 'visible') void restore() }
    const storage = (event: StorageEvent) => { if (current.current && event.key === profileAppearanceKey(current.current)) { setSelection(event.newValue); refresh() } }
    window.addEventListener('offline', offline); window.addEventListener('online', refresh); window.addEventListener('focus', refresh)
    window.addEventListener('storage', storage); document.addEventListener('visibilitychange', refresh)
    const timer = window.setInterval(refresh, 60000)
    return () => { active = false; invalidate(); unsubscribe(); clearInterval(timer); window.removeEventListener('offline', offline); window.removeEventListener('online', refresh); window.removeEventListener('focus', refresh); window.removeEventListener('storage', storage); document.removeEventListener('visibilitychange', refresh) }
  }, [restore])
  const snapshot = verified?.account === account ? verified?.snapshot : null
  const owned = !!snapshot?.entitlements.some(item => item.productId === profileFrameOffer.productId)
  const equipped = !!verifiedProfileFrame(selection, snapshot?.entitlements ?? [], navigator.onLine)
  const equip = async () => {
    const id = current.current
    if (!id || busy) return
    setBusy(true)
    const data = await restore()
    if (id === current.current) {
      if (data?.entitlements.some(item => item.productId === profileFrameOffer.productId)) {
        try { localStorage.setItem(profileAppearanceKey(id), profileFrameOffer.productId); setSelection(profileFrameOffer.productId); setMessage('Meadow frame equipped on this device.') } catch { setMessage('Your frame choice could not be saved on this device.') }
      }
      setBusy(false)
    }
  }
  const remove = () => {
    if (!account) return
    try { localStorage.removeItem(profileAppearanceKey(account)); setSelection(null); setMessage('Standard profile appearance selected. You still own Meadow.') } catch { setMessage('Your choice could not be saved.') }
  }
  const checkout = async () => {
    if (!testMode || !account || busy || !adult || !uk || !termsAccepted || owned || !snapshot) return
    const version = generation.current
    const id = account
    setBusy(true); setMessage('Opening Stripe test checkout…')
    try {
      const url = await startCosmeticCheckout(profileFrameOffer.id, { policyVersion: paymentEligibilityVersion, adultPayer: adult, residenceCountry: 'GB', paymentAuthorised: adult }, {version:profileTermsVersion,immediateDelivery:termsAccepted})
      if (version === generation.current) location.assign(url)
    } catch (error) { if (version === generation.current) setMessage((error as Error).message) }
    finally { if (id === current.current) setBusy(false) }
  }
  const returned = new URLSearchParams(location.search).get('checkout')
  const session = new URLSearchParams(location.search).get('session_id')
  const payment = snapshot?.payments.find(item => item.checkout_session_id === session)
  const order = snapshot?.payments.find(item => item.offer_id === profileFrameOffer.id)
  const saveTerms = (includeOrder: boolean) => {
    const reference = includeOrder && order ? `TEST order record — no real charge\nReference: ${order.id}\nCreated: ${order.created_at}\nVerified account status: ${order.status}\nAmount: GBP ${(order.amount_minor/100).toFixed(2)}\nSaved: ${new Date().toISOString()}\nA pending/failed/cancelled order is not a confirmed payment.\n\n` : ''
    const url=URL.createObjectURL(new Blob([reference+profilePurchaseTerms],{type:'text/plain;charset=utf-8'})),link=document.createElement('a')
    link.href=url;link.download=includeOrder&&order?`zenplay-order-${order.id}.txt`:`zenplay-meadow-terms-${profileTermsVersion}.txt`;link.click();setTimeout(()=>URL.revokeObjectURL(url),1000)
  }
  return <>
    {!hideIdentity ? <div data-profile-star-setting={starPilot && stars.worn ? stars.setting.id : undefined} style={starPilot && stars.preferences.accent && stars.worn ? { '--star-accent': starAccent(stars.worn) } as CSSProperties : undefined} tabIndex={starPilot ? -1 : undefined} className={`zp-profile-identity${starPilot ? ' zp-profile-hero' : ''}`}><span aria-hidden="true" data-profile-avatar className={`zp-profile-avatar${equipped ? ' zp-profile-avatar--meadow' : ''}`}>{name?.slice(0, 1).toUpperCase() ?? '♧'}</span><div className="zp-profile-hero-copy">{starPilot ? <p className="zp-profile-hero-eyebrow">Your games room</p> : null}<p className="text-xl font-semibold zp-star-name">{name ?? (starPilot ? 'Make yourself at home' : 'Your games room')}{starPilot && stars.visible ? <StarBadge count={stars.count} worn={stars.worn?.id} /> : null}{starPilot && keepsake.selected ? <span className="zp-profile-earned" aria-label={`Earned emblem: ${emblemName(keepsake.selected.id, keepsake.selected.title)}`}><AchievementEmblem reference={keepsake.selected.artworkRef ?? `achievement/${keepsake.selected.id}`} earned /></span> : null}</p><p>Private · Free · Ad-free</p>{equipped ? <p className="text-sm">Meadow frame equipped</p> : null}</div>{starPilot ? <div className="zp-profile-hero-records"><span><strong>{completions === null ? '—' : completions.toLocaleString()}</strong> games completed</span>{favouriteGame ? <span>{favouriteGame}</span> : null}<button className="zp-profile-edit" onClick={onEditProfile}>{name ? 'Edit profile' : 'Add your name'}</button></div> : null}</div> : null}
    {starPilot ? <ProfileStars stars={stars} name={name} keepsake={keepsake.selected} /> : null}
    {testMode && !starPilot ? <section className="zp-profile-customisation" aria-labelledby="profile-customisation-title">
      <div><p className="zp-eyebrow">Make yourself at home</p><h2 id="profile-customisation-title">A little more you.</h2><p>Optional profile customisation · test only</p></div>
      <div className="zp-profile-frame-offer"><span aria-hidden="true" className="zp-profile-avatar zp-profile-avatar--meadow zp-profile-frame-preview">{name?.slice(0, 1).toUpperCase() ?? '♧'}</span><div><h3>Meadow profile frame</h3><p>A leafy green border for your private profile. No game advantages, rewards or extra features.</p><p><strong>£2</strong> · one time · test price, no real money</p></div></div>
      <p>One frame for this account. Equip it on each device after signing in. Online verification is required; offline, your standard profile appears. Any refund or open/lost dispute suspends the frame.</p>
      <details><summary className="cursor-pointer py-2 font-semibold">Purchase terms and 14-day refunds</summary><p>£2 total, once. Delivery after verified payment. Full, no-reason refund within 14 calendar days, with no fee deduction. Immediate delivery does not waive cancellation or refund rights.</p><pre className="whitespace-pre-wrap break-words font-sans text-sm">{profilePurchaseTerms}</pre></details>
      <div className="flex flex-wrap gap-3"><button className="zen-game-button" onClick={()=>saveTerms(false)}>Save purchase terms</button><button className="zen-game-button" disabled={!order} onClick={()=>saveTerms(true)}>Save order record</button></div>
      {owned ? <div className="flex flex-wrap gap-3"><button className="zen-game-button" disabled={busy || equipped} onClick={() => void equip()}>{equipped ? 'Meadow equipped' : 'Equip Meadow frame'}</button><button className="zen-game-button" disabled={!equipped} onClick={remove}>Use standard appearance</button></div> : <><fieldset disabled={busy} className="zp-profile-payer"><legend>Before test checkout</legend><label><input type="checkbox" checked={adult} onChange={event => setAdult(event.target.checked)} />I am 18 or over and authorised to use this payment method.</label><label><input type="checkbox" checked={uk} onChange={event => setUk(event.target.checked)} />I live in the United Kingdom.</label><label><input id="profile-purchase-terms" type="checkbox" checked={termsAccepted} onChange={event => setTermsAccepted(event.target.checked)} />Deliver Meadow after payment confirmation. I have read the purchase terms; my 14-day refund rights remain.</label></fieldset><p>A UK billing address is also required. Failed checks can leave a temporary bank authorisation.</p><button className="zen-game-button" disabled={!account || !snapshot || busy || !adult || !uk || !termsAccepted} onClick={() => void checkout()}>Buy Meadow frame · £2 test</button></>}
      <button className="zen-game-button" disabled={!account || busy} onClick={() => void restore()}>Check frame / restore purchase</button>
      {returned === 'cancelled' ? <p>Checkout cancelled. This return does not confirm a payment.</p> : returned === 'success' ? <p>{payment?.status === 'paid' ? 'Test payment confirmed by the server.' : 'No purchase is granted by this return. Check your account for server confirmation.'}</p> : null}
      <p role="status">{message}</p>
      <p>Adam Johnston trading as Uxillary · <a href="mailto:support@adamj.link">support@adamj.link</a>. This pilot cannot take real money. Live checkout remains disabled.</p>
    </section> : null}
  </>
}
