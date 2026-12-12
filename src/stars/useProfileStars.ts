import { useCallback, useEffect, useRef, useState } from 'react'
import { accountService } from '../sync/browser'
import { readCommerce, startCosmeticCheckout, type CommerceSnapshot } from '../commerce/browser'
import { paymentEligibilityVersion } from '../../supabase/functions/_shared/paymentEligibility'
import { profileStarOffer, starTermsVersion } from '../../supabase/functions/_shared/profileStars'
import { starVisibilityKey, validStarCount } from './model'

// Never enable hosted/public checkout through a client flag.
export const starPilot = import.meta.env.DEV && import.meta.env.VITE_PROFILE_STARS_PREVIEW === 'loopback' && import.meta.env.VITE_COMMERCE_SIMULATION === 'loopback'
export const useProfileStars = () => {
  const [account, setAccount] = useState<string | null>(null)
  const [verified, setVerified] = useState<{ account: string; snapshot: CommerceSnapshot } | null>(null)
  const [visible, setVisible] = useState(true), [online, setOnline] = useState(true), [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('Sign in below to start your star collection.')
  const current = useRef<string | null>(null), generation = useRef(0)
  const restore = useCallback(async () => {
    const id = current.current, version = ++generation.current
    if (!id || !navigator.onLine) { setVerified(null); return }
    try {
      const snapshot = await readCommerce()
      if (version !== generation.current || current.current !== id || !navigator.onLine) return
      if (!validStarCount(snapshot.starCount)) throw Error('Star verification unavailable')
      setVerified({ account: id, snapshot })
      const query = new URLSearchParams(location.search)
      const payment = snapshot.payments.find(item => item.checkout_session_id === query.get('session_id') && item.offer_id === profileStarOffer.id)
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
    const invalidate = () => { ++generation.current; current.current = null }
    const update = (id: string | null) => {
      if (!active) return
      if (id && current.current === id) { void restore(); return }
      ++generation.current; current.current = id; setAccount(id); setVerified(null); setBusy(false)
      try { setVisible(!id || localStorage.getItem(starVisibilityKey(id)) !== 'hidden') } catch { setVisible(true) }
      if (id) void restore()
      else setMessage('Sign in below to start your star collection.')
    }
    const unsubscribe = accountService.subscribeToAuthChanges(user => { notified = true; update(user?.id ?? null) })
    void accountService.getCurrentUser().then(user => { if (!notified) update(user?.id ?? null) }).catch(() => update(null))
    const offline = () => { ++generation.current; setOnline(false); setVerified(null); setBusy(false); setMessage('Reconnect to verify your stars. Your free games are ready to play.') }
    const refresh = () => { setOnline(navigator.onLine); if (current.current && document.visibilityState === 'visible') void restore() }
    const storage = (event: StorageEvent) => { if (current.current && event.key === starVisibilityKey(current.current)) setVisible(event.newValue !== 'hidden') }
    setOnline(navigator.onLine)
    window.addEventListener('offline', offline); window.addEventListener('online', refresh); window.addEventListener('focus', refresh)
    window.addEventListener('storage', storage); document.addEventListener('visibilitychange', refresh)
    const timer = window.setInterval(refresh, 60000)
    return () => { active = false; invalidate(); unsubscribe(); clearInterval(timer); window.removeEventListener('offline', offline); window.removeEventListener('online', refresh); window.removeEventListener('focus', refresh); window.removeEventListener('storage', storage); document.removeEventListener('visibilitychange', refresh) }
  }, [restore])
  const snapshot = online && verified?.account === account ? verified?.snapshot : null
  const count = snapshot?.starCount ?? 0
  const toggle = () => {
    if (!account) return
    try { localStorage.setItem(starVisibilityKey(account), visible ? 'hidden' : 'visible'); setVisible(!visible) }
    catch { setMessage('Your badge preference could not be saved on this device.') }
  }
  const checkout = async () => {
    const id = current.current, version = generation.current
    if (!starPilot || !id || !snapshot || busy || !navigator.onLine) return
    setBusy(true); setMessage('Opening checkout for one £2 star…')
    try {
      const url = await startCosmeticCheckout(profileStarOffer.id,
        { policyVersion: paymentEligibilityVersion, adultPayer: true, residenceCountry: 'GB', paymentAuthorised: true },
        { version: starTermsVersion, immediateDelivery: true })
      if (current.current === id && version === generation.current && navigator.onLine) location.assign(url)
    } catch (error) { if (current.current === id && version === generation.current) setMessage((error as Error).message) }
    finally { if (current.current === id) setBusy(false) }
  }
  return { account, count, visible, online, checked: !!snapshot, busy, message, restore, toggle, checkout }
}
