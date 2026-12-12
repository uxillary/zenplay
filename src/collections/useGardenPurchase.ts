import { useCallback, useEffect, useRef, useState } from 'react'
import { accountService } from '../sync/browser'
import { readCommerce, startCosmeticCheckout } from '../commerce/browser'
import { gardenBundleOffer, gardenTermsVersion } from '../../supabase/functions/_shared/supportOffers'
import { paymentEligibilityVersion } from '../../supabase/functions/_shared/paymentEligibility'
import { gardenIsEquipped, gardenSelectionKey, hasGardenLease, verifyGardenSnapshot, type GardenLease } from './gardenOwnership'

export const useGardenPurchase = () => {
  const [account, setAccount] = useState<string | null>(null)
  const [lease, setLease] = useState<GardenLease | null>(null)
  const [selection, setSelection] = useState<string | null>(null)
  const [message, setMessage] = useState('Sign in below to try the local collection purchase.')
  const [busy, setBusy] = useState(false), [checked, setChecked] = useState(false)
  const [now, setNow] = useState(Date.now), [online, setOnline] = useState(navigator.onLine)
  const current = useRef<string | null>(null), generation = useRef(0)
  const restore = useCallback(async () => {
    const id = current.current, version = ++generation.current
    if (!id || !navigator.onLine) return null
    try {
      const snapshot = await readCommerce()
      if (version !== generation.current || id !== current.current || !navigator.onLine) return null
      const fresh = verifyGardenSnapshot(id, snapshot.entitlements, Date.now())
      setLease(fresh); setChecked(true); setNow(Date.now())
      setMessage(fresh ? 'English Garden ownership verified for this account.' : 'Account checked. No English Garden purchase confirmed.')
      return fresh
    } catch {
      if (version === generation.current) { setLease(null); setChecked(false); setMessage('Unable to verify the collection. Your saved free appearance remains available.') }
      return null
    }
  }, [])
  useEffect(() => {
    let active = true, changed = false
    const invalidate = () => { ++generation.current; current.current = null }
    const update = (id: string | null) => {
      if (!active) return
      if (id === current.current && id) { if (navigator.onLine) void restore(); return }
      ++generation.current; current.current = id; setAccount(id); setLease(null); setChecked(false); setBusy(false)
      try { setSelection(id ? localStorage.getItem(gardenSelectionKey(id)) : null) } catch { setSelection(null) }
      if (id && navigator.onLine) void restore()
      else setMessage('Sign in below to try the local collection purchase.')
    }
    const unsubscribe = accountService.subscribeToAuthChanges(user => { changed = true; update(user?.id ?? null) })
    void accountService.getCurrentUser().then(user => { if (!changed) update(user?.id ?? null) }).catch(() => update(null))
    const offline = () => { ++generation.current; setOnline(false); setNow(Date.now()); setMessage('Offline: a verified collection can stay equipped in this session for up to 24 hours. Reloading needs an online ownership check.') }
    const reconnect = () => { setOnline(true); setLease(null); setChecked(false); void restore() }
    const refresh = () => { setNow(Date.now()); if (!document.hidden && navigator.onLine) void restore() }
    const storage = (event: StorageEvent) => {
      if (current.current && (event.key === gardenSelectionKey(current.current) || event.key === null)) {
        setSelection(event.newValue); if (navigator.onLine) void restore()
      }
    }
    window.addEventListener('online', reconnect); window.addEventListener('offline', offline); window.addEventListener('focus', refresh); window.addEventListener('storage', storage)
    document.addEventListener('visibilitychange', refresh)
    const timer = setInterval(refresh, 30000)
    return () => { active = false; invalidate(); unsubscribe(); clearInterval(timer); window.removeEventListener('online', reconnect); window.removeEventListener('offline', offline); window.removeEventListener('focus', refresh); window.removeEventListener('storage', storage); document.removeEventListener('visibilitychange', refresh) }
  }, [restore])
  const equip = async () => {
    if (busy) return
    const id = current.current
    if (!id) return
    setBusy(true)
    const verified = navigator.onLine ? await restore() : lease
    if (id === current.current && hasGardenLease(verified, id, Date.now())) {
      try { localStorage.setItem(gardenSelectionKey(id), gardenBundleOffer.productId); setSelection(gardenBundleOffer.productId); setMessage('English Garden equipped: card back, table and profile frame.') } catch { setMessage('Your collection choice could not be saved on this device.') }
    }
    if (id === current.current) setBusy(false)
  }
  const remove = () => {
    if (!account) return
    try { localStorage.removeItem(gardenSelectionKey(account)); setSelection(null); setMessage('Your saved free appearance is back. You still own English Garden.') } catch { setMessage('Your choice could not be saved.') }
  }
  const checkout = async () => {
    if (!account || busy || !online || !checked || hasGardenLease(lease, account, Date.now())) return
    const id = account, version = generation.current
    setBusy(true)
    try {
      const url = await startCosmeticCheckout(gardenBundleOffer.id, { policyVersion: paymentEligibilityVersion, adultPayer: true, residenceCountry: 'GB', paymentAuthorised: true }, { version: gardenTermsVersion, immediateDelivery: true })
      if (version === generation.current && id === current.current) location.assign(url)
    } catch (error) { if (version === generation.current) setMessage((error as Error).message) }
    finally { if (id === current.current) setBusy(false) }
  }
  return { account, owned: hasGardenLease(lease, account, now), equipped: gardenIsEquipped(lease, account, selection, now), message, busy, checked, online, restore, equip, remove, checkout }
}
