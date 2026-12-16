import { useCallback, useEffect, useRef, useState } from 'react'
import { accountService } from '../sync/browser'
import { readProfileStars, startCosmeticCheckout, startLiveStarCheckout, type CommerceSnapshot } from '../commerce/browser'
import { paymentEligibilityVersion } from '../../supabase/functions/_shared/paymentEligibility'
import { profileStarOffer, starTermsVersion } from '../../supabase/functions/_shared/profileStars'
import { starVisibilityKey } from './model'
import { resolveStarMode, verifiedStarSnapshot } from './runtime'
import { liveStarTermsVersion } from '../../supabase/functions/_shared/profileStarTerms'
import { defaultStarPreferences, goalStar, parseStarPreferences, purchaseReveal, starPreferenceKey, wornStar, type PurchaseReveal, type StarPreferences } from './collection'
import { favouriteStars, ownedStarSetting } from './presentation'
import { lookAvailable, parseSavedLooks } from './lookbook'

// A build flag displays the collection; server/database controls alone permit sales.
export const starCommerceMode = resolveStarMode(import.meta.env.DEV, import.meta.env.VITE_PROFILE_STARS_MODE, import.meta.env.VITE_COMMERCE_SIMULATION, import.meta.env.VITE_PROFILE_STARS_PREVIEW)
export const starSimulation = starCommerceMode === 'simulation'
export const starLive = starCommerceMode === 'live'
export const starPilot = starCommerceMode !== 'off'
export const useProfileStars = () => {
  const [account, setAccount] = useState<string | null>(null)
  const [verified, setVerified] = useState<{ account: string; snapshot: CommerceSnapshot } | null>(null)
  const [visible, setVisible] = useState(true), [online, setOnline] = useState(true), [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('Sign in below to start your star collection.')
  const [preferences, setPreferences] = useState<StarPreferences>(defaultStarPreferences)
  const [reveal, setReveal] = useState<PurchaseReveal | null>(null)
  const current = useRef<string | null>(null), generation = useRef(0), identityGeneration = useRef(0)
  const restore = useCallback(async () => {
    const id = current.current, version = ++generation.current
    if (!id || !navigator.onLine) { setVerified(null); return }
    try {
      const snapshot = await readProfileStars(starLive)
      if (version !== generation.current || current.current !== id || !navigator.onLine) return
      if (!verifiedStarSnapshot(snapshot, starCommerceMode)) throw Error('Star verification unavailable')
      setVerified({ account: id, snapshot })
      setReveal(previous => previous && snapshot.payments.some(payment => payment.id === previous.payment && payment.status === 'paid') && purchaseReveal(snapshot.starCount ?? 0,previous.before,previous.quantity,previous.payment) ? previous : null)
      window.dispatchEvent(new Event('zenplay-profile-purchases-checked'))
      const query = new URLSearchParams(location.search)
      const payment = snapshot.payments.find(item => item.checkout_session_id === query.get('session_id') && item.offer_id === profileStarOffer.id)
      // Only this tab's initiated checkout can reveal. Restoration, old return links
      // and duplicate signed events never produce another celebration.
      try {
        const key = starPreferenceKey(id, starCommerceMode) + '/purchase'
        const pending = JSON.parse(sessionStorage.getItem(key) ?? 'null')
        if (query.get('stars_checkout') === 'success' && payment?.status === 'paid' && snapshot.starOrders?.some(order => order.id === payment.id && order.confirmation_text)
          && pending?.session === payment.checkout_session_id && Date.now() - pending.at < 86400000 && Date.now() >= pending.at) {
          const result = pending.quantity === payment.amount_minor / 200 ? purchaseReveal(snapshot.starCount ?? 0, pending.before, pending.quantity, payment.id) : null
          if (result && !localStorage.getItem(key + '/' + payment.id)) {
            localStorage.setItem(key + '/' + payment.id, 'seen'); sessionStorage.removeItem(key); setReveal(result)
          }
        }
      } catch { /* Storage failure never affects verified ownership. */ }
      setMessage(query.get('stars_checkout') === 'cancelled' ? 'Checkout closed. Your collection is unchanged.'
        : query.get('stars_checkout') === 'success' && payment?.status !== 'paid' ? 'No star confirmed for this checkout. Your total comes from verified payments.'
          : snapshot.starCount ? `${snapshot.starCount} ${snapshot.starCount === 1 ? 'star' : 'stars'} verified in your account.` : 'Your first star is waiting to take its place.')
    } catch {
      if (version === generation.current) { setVerified(null); setMessage('Unable to verify your stars. Reconnect and check your account.') }
    }
  }, [])
  useEffect(() => {
    if (!starPilot) return
    let active = true, notified = false
    const invalidate = () => { ++generation.current; ++identityGeneration.current; current.current = null }
    const update = (id: string | null) => {
      if (!active) return
      if (id && current.current === id) { void restore(); return }
      ++generation.current; ++identityGeneration.current; current.current = id; setAccount(id); setVerified(null); setBusy(false); setReveal(null)
      try { setVisible(!id || localStorage.getItem(starVisibilityKey(id)) !== 'hidden') } catch { setVisible(true) }
      try { setPreferences(parseStarPreferences(id ? localStorage.getItem(starPreferenceKey(id, starCommerceMode)) : null)) } catch { setPreferences(defaultStarPreferences) }
      if (id) void restore()
      else setMessage('Sign in below to start your star collection.')
    }
    const unsubscribe = accountService.subscribeToAuthChanges(user => { notified = true; update(user?.id ?? null) })
    void accountService.getCurrentUser().then(user => { if (!notified) update(user?.id ?? null) }).catch(() => update(null))
    const offline = () => { ++generation.current; ++identityGeneration.current; setOnline(false); setVerified(null); setBusy(false); setReveal(null); setMessage('Reconnect to verify your stars. Your free games are ready to play.') }
    const refresh = () => { setOnline(navigator.onLine); if (current.current && document.visibilityState === 'visible') void restore() }
    const storage = (event: StorageEvent) => {
      if (current.current && event.key === starVisibilityKey(current.current)) setVisible(event.newValue !== 'hidden')
      if (current.current && event.key === starPreferenceKey(current.current, starCommerceMode)) setPreferences(parseStarPreferences(event.newValue))
    }
    setOnline(navigator.onLine)
    window.addEventListener('offline', offline); window.addEventListener('online', refresh); window.addEventListener('focus', refresh)
    window.addEventListener('storage', storage); document.addEventListener('visibilitychange', refresh)
    const timer = window.setInterval(refresh, 60000)
    return () => { active = false; invalidate(); unsubscribe(); clearInterval(timer); window.removeEventListener('offline', offline); window.removeEventListener('online', refresh); window.removeEventListener('focus', refresh); window.removeEventListener('storage', storage); document.removeEventListener('visibilitychange', refresh) }
  }, [restore])
  const snapshot = online && verified?.account === account ? verified?.snapshot : null
  const count = snapshot?.starCount ?? 0
  const pendingOrder = snapshot?.payments.find(payment => payment.offer_id === profileStarOffer.id && ['initiated', 'failed'].includes(payment.status))
  const pendingQuantity = pendingOrder && Number.isInteger(pendingOrder.amount_minor / 200) && pendingOrder.amount_minor >= 200 && pendingOrder.amount_minor <= 5000 ? pendingOrder.amount_minor / 200 : null
  const savePreferences = (change: Partial<StarPreferences>) => {
    if (!account) return false
    const looks = change.looks ? parseSavedLooks(change.looks) : preferences.looks
    // A remembered look may become unavailable after a refund. Renaming/removing
    // that memory is harmless; a new locked appearance cannot be saved as owned.
    if (change.looks && looks.some(look => !lookAvailable(count, look) && !preferences.looks.some(previous => previous.id === look.id && previous.stage === look.stage && previous.setting === look.setting))) return false
    const value = { ...preferences, ...change, looks, ...(change.favourites ? { favourites: favouriteStars(count, change.favourites).map(stage => stage.id) } : {}) }
    if (change.worn && wornStar(count, change.worn)?.id !== change.worn) return false
    if (change.setting && ownedStarSetting(count, change.setting).id !== change.setting) return false
    try { const key = starPreferenceKey(account, starCommerceMode), raw = JSON.stringify(value); localStorage.setItem(key, raw); setPreferences(value); window.dispatchEvent(new StorageEvent('storage', { key, newValue: raw })); setMessage('Your collection style is saved on this device.'); return true }
    catch { setMessage('Your collection style could not be saved on this device.'); return false }
  }
  const setBadgeVisibility = (next: boolean) => {
    if (!account) return false
    try { const key = starVisibilityKey(account), raw = next ? 'visible' : 'hidden'; localStorage.setItem(key, raw); setVisible(next); window.dispatchEvent(new StorageEvent('storage', { key, newValue: raw })); return true }
    catch { setMessage('Your badge preference could not be saved on this device.'); return false }
  }
  const toggle = () => setBadgeVisibility(!visible)
  // A snapshot refresh must not cancel checkout; identity/offline changes still do.
  const checkout = async (quantity = 1) => {
    const id = current.current, version = identityGeneration.current
    if (!starPilot || !id || !snapshot || snapshot.starCheckoutAvailable !== true || busy || !navigator.onLine) return
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 25) return
    setBusy(true); setMessage(`Opening checkout for ${quantity} ${quantity === 1 ? 'star' : 'stars'} · £${quantity * 2}…`)
    try {
      const url = await (starLive ? startLiveStarCheckout : startCosmeticCheckout)(profileStarOffer.id,
        { policyVersion: paymentEligibilityVersion, adultPayer: true, residenceCountry: 'GB', paymentAuthorised: true },
        { version: starLive ? liveStarTermsVersion : starTermsVersion, immediateDelivery: true }, quantity)
      if (current.current === id && version === identityGeneration.current && navigator.onLine) {
        try { sessionStorage.setItem(starPreferenceKey(id, starCommerceMode) + '/purchase', JSON.stringify({ session: decodeURIComponent(url).match(/cs_(?:test|live)_[A-Za-z0-9_-]+/)?.[0], before: count, quantity, at: Date.now() })) } catch { /* Reveal is optional. */ }
        location.assign(url)
      }
    } catch (error) { if (current.current === id && version === identityGeneration.current) setMessage((error as Error).message) }
    finally { if (current.current === id && version === identityGeneration.current) setBusy(false) }
  }
  return { account, count, visible, online, checked: !!snapshot, checkoutAvailable: snapshot?.starCheckoutAvailable === true, orders: snapshot?.starOrders ?? [], busy, message, restore, toggle, checkout,
    preferences, savePreferences, worn: wornStar(count, preferences.worn), goal: goalStar(count, preferences.goal), reveal, dismissReveal: () => setReveal(null), pendingQuantity,
    setting: ownedStarSetting(count, preferences.setting), favourites: favouriteStars(count, preferences.favourites), setBadgeVisibility }
}
