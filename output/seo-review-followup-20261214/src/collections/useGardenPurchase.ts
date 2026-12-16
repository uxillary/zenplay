import { useCallback, useEffect, useRef, useState } from 'react'
import { accountService } from '../sync/browser'
import { getBrowserSupabaseClient } from '../lib/supabaseAccountService'
import { readCommerce, readGardenOwnership, startCosmeticCheckout } from '../commerce/browser'
import { gardenBundleOffer, gardenTermsVersion } from '../../supabase/functions/_shared/supportOffers'
import { paymentEligibilityVersion } from '../../supabase/functions/_shared/paymentEligibility'
import type { GardenPublicKeys, GardenReceipt } from '../../supabase/functions/_shared/gardenReceipt'
import { cacheGardenReceipt, clearGardenReceipt, loadGardenReceipt, rememberedGardenAccountKey } from './gardenReceiptCache'
import { gardenIsEquipped, gardenSelectionKey, hasGardenLease, verifyGardenSnapshot, type GardenLease } from './gardenOwnership'

const publicKeys: GardenPublicKeys = (() => { try { return JSON.parse(import.meta.env.VITE_GARDEN_RECEIPT_PUBLIC_KEYS ?? '{}') as GardenPublicKeys } catch { return {} } })()
const leaseFrom = (receipt: GardenReceipt): GardenLease | null => receipt.owned && receipt.paymentId ? { accountId: receipt.accountId, verifiedAt: receipt.issuedAt, paymentId: receipt.paymentId, expiresAt: receipt.expiresAt } : null
export const useGardenPurchase = () => {
  const [account, setAccount] = useState<string | null>(null), [lease, setLease] = useState<GardenLease | null>(null)
  const [selection, setSelection] = useState<string | null>(null), [message, setMessage] = useState('Sign in to buy or restore your collection.')
  const [busy, setBusy] = useState(false), [checked, setChecked] = useState(false), [durable, setDurable] = useState(false)
  const [notOwned, setNotOwned] = useState(false)
  const [now, setNow] = useState(Date.now), [online, setOnline] = useState(navigator.onLine)
  const current = useRef<string | null>(null), generation = useRef(0), active = useRef(false)
  const restore = useCallback(async () => {
    const id = current.current, version = ++generation.current
    if (!id || !navigator.onLine) return null
    try {
      const snapshot = await (Object.keys(publicKeys).length ? readGardenOwnership() : readCommerce())
      if (!active.current || version !== generation.current || id !== current.current || !navigator.onLine) return null
      const receipt = await cacheGardenReceipt(localStorage, id, snapshot.gardenReceipt, publicKeys, Date.now(), () => active.current && version === generation.current && id === current.current)
      if (!active.current || version !== generation.current || id !== current.current) return null
      const fresh = verifyGardenSnapshot(id, snapshot.entitlements, Date.now())
      const matching = receipt && receipt.owned === !!fresh
      if (!matching) clearGardenReceipt(localStorage, id)
      const next = matching ? leaseFrom(receipt) : fresh
      setLease(next); setDurable(!!matching && receipt.owned); setChecked(true); setNotOwned(!fresh); setNow(Date.now())
      setMessage(fresh ? matching ? 'English Garden ownership verified. Saved for offline use.' : 'English Garden ownership verified. Offline setup is unavailable on this preview.' : 'Account checked. No English Garden purchase confirmed.')
      return next
    } catch {
      if (active.current && version === generation.current) setMessage('We could not reach your account. A saved, verified collection stays available until its offline check expires.')
      return null
    }
  }, [])
  useEffect(() => {
    active.current = true; let changed = false, listening = true
    const invalidate = () => { active.current = false; ++generation.current; current.current = null }
    const forget = () => {
      if (current.current) clearGardenReceipt(localStorage, current.current)
      ++generation.current; current.current = null; setAccount(null); setLease(null); setChecked(false); setNotOwned(false); setDurable(false); setSelection(null)
      setMessage('Sign in to buy or restore your collection.')
    }
    const update = async (id: string | null) => {
      if (!active.current || !listening) return
      if (!id) { if (navigator.onLine) forget(); return }
      if (id === current.current) { if (navigator.onLine) void restore(); return }
      if (current.current) clearGardenReceipt(localStorage, current.current)
      const version = ++generation.current; current.current = id; setAccount(id); setLease(null); setChecked(false); setNotOwned(false); setDurable(false); setBusy(false)
      try { setSelection(localStorage.getItem(gardenSelectionKey(id))) } catch { setSelection(null) }
      const receipt = await loadGardenReceipt(localStorage, id, publicKeys, Date.now())
      if (!active.current || version !== generation.current || current.current !== id) return
      if (receipt) { setLease(leaseFrom(receipt)); setDurable(receipt.owned); setChecked(true); setMessage(receipt.owned ? 'English Garden is ready offline.' : 'No saved collection ownership. Connect to restore purchases.') }
      if (navigator.onLine) void restore()
    }
    if (!navigator.onLine) { try { const id = localStorage.getItem(rememberedGardenAccountKey); if (id) void update(id) } catch { /* No offline proof. */ } }
    const unsubscribe = accountService.subscribeToAuthChanges(user => { changed = true; void update(user?.id ?? null) })
    const auth = getBrowserSupabaseClient()?.auth.onAuthStateChange(event => { if (event === 'SIGNED_OUT' && active.current) forget() })
    void accountService.getCurrentUser().then(user => { if (listening && !changed) void update(user?.id ?? null) }).catch(() => { if (listening && navigator.onLine && !current.current) forget() })
    const offline = () => { ++generation.current; setOnline(false); setNow(Date.now()); setMessage('You’re offline. Collections saved for offline use remain available until their next check is due.') }
    const reconnect = () => { setOnline(true); void restore() }
    const refresh = () => { setNow(Date.now()); if (!document.hidden && navigator.onLine) void restore() }
    const storage = (event: StorageEvent) => {
      if (!current.current) return
      if (event.key === rememberedGardenAccountKey && event.newValue === null || event.key === null) { forget(); return }
      if (event.key === gardenSelectionKey(current.current)) setSelection(event.newValue)
      if (event.key === `zenplay-garden-receipt/${current.current}`) {
        const id = current.current
        void loadGardenReceipt(localStorage, id, publicKeys, Date.now()).then(receipt => { if (active.current && current.current === id) { setLease(receipt ? leaseFrom(receipt) : null); setDurable(!!receipt?.owned) } })
      }
    }
    window.addEventListener('online', reconnect); window.addEventListener('offline', offline); window.addEventListener('focus', refresh); window.addEventListener('storage', storage); document.addEventListener('visibilitychange', refresh)
    const timer = setInterval(refresh, 30000)
    return () => { listening = false; invalidate(); unsubscribe(); auth?.data.subscription.unsubscribe(); clearInterval(timer); window.removeEventListener('online', reconnect); window.removeEventListener('offline', offline); window.removeEventListener('focus', refresh); window.removeEventListener('storage', storage); document.removeEventListener('visibilitychange', refresh) }
  }, [restore])
  const equip = async () => {
    const id = current.current; if (!id || busy) return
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
    if (!account || busy || !online || !checked || !notOwned || hasGardenLease(lease, account, Date.now())) return
    const id = account, version = generation.current; setBusy(true)
    try {
      const url = await startCosmeticCheckout(gardenBundleOffer.id, { policyVersion: paymentEligibilityVersion, adultPayer: true, residenceCountry: 'GB', paymentAuthorised: true }, { version: gardenTermsVersion, immediateDelivery: true })
      if (version === generation.current && id === current.current) location.assign(url)
    } catch (error) { if (version === generation.current) setMessage((error as Error).message) }
    finally { if (id === current.current) setBusy(false) }
  }
  return { account, owned: hasGardenLease(lease, account, now), equipped: gardenIsEquipped(lease, account, selection, now), message, busy, checked, online, canBuy: online && checked && notOwned, durable, offlineUntil: durable ? lease?.expiresAt ?? null : null, restore, equip, remove, checkout }
}
