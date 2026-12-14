import { useCallback, useEffect, useRef, useState } from 'react'
import { accountService } from '../sync/browser'
import { readProfileStars, type CommerceSnapshot } from '../commerce/browser'
import { starCommerceMode, starLive, starPilot } from '../stars/useProfileStars'
import { defaultStarPreferences, parseStarPreferences, starPreferenceKey, wornStar } from '../stars/collection'
import { unlockedForms } from './collection'
import { ownedStarSetting } from '../stars/presentation'
import { starVisibilityKey } from '../stars/model'

const mode = starPilot ? starCommerceMode : 'live'
export const useProfileInventory = () => {
  const [state, setState] = useState<{ account: string | null; status: 'guest' | 'checking' | 'verified' | 'unavailable'; snapshot: CommerceSnapshot | null }>({ account: null, status: 'guest', snapshot: null })
  const [preferences, setPreferences] = useState(defaultStarPreferences)
  const [visible, setVisible] = useState(true)
  const [message, setMessage] = useState('')
  const current = useRef<string | null>(null), revision = useRef(0)
  const restore = useCallback(async () => {
    const id = current.current, request = ++revision.current
    if (!id) return
    setState(previous => previous.account === id && previous.status === 'verified' ? previous : { account: id, status: 'checking', snapshot: null })
    try {
      if (!navigator.onLine) throw Error('Offline')
      const snapshot = await readProfileStars(starLive || !starPilot)
      if (snapshot.mode !== (mode === 'live' ? 'live' : 'test') || !Number.isSafeInteger(snapshot.starCount) || snapshot.starCount! < 0 || !Array.isArray(snapshot.entitlements)) throw Error('Unverified inventory')
      if (current.current === id && request === revision.current) setState({ account: id, status: 'verified', snapshot })
    } catch { if (current.current === id && request === revision.current) setState({ account: id, status: 'unavailable', snapshot: null }) }
  }, [])
  useEffect(() => {
    let active = true, notified = false
    const update = (id: string | null) => {
      if (!active) return
      current.current = id; ++revision.current; setMessage('')
      try { setPreferences(parseStarPreferences(id ? localStorage.getItem(starPreferenceKey(id, mode)) : null)); setVisible(!id || localStorage.getItem(starVisibilityKey(id)) !== 'hidden') } catch { setPreferences(defaultStarPreferences); setVisible(true) }
      setState({ account: id, status: id ? 'checking' : 'guest', snapshot: null })
      if (id) void restore()
    }
    const unsubscribe = accountService.subscribeToAuthChanges(user => { notified = true; update(user?.id ?? null) })
    void Promise.resolve().then(() => accountService.configured ? accountService.getCurrentUser() : null).then(user => { if (!notified) update(user?.id ?? null) }).catch(() => update(null))
    const refresh = () => { if (!document.hidden) void restore() }
    const offline = () => { ++revision.current; setState(previous => ({ ...previous, status: previous.account ? 'unavailable' : 'guest', snapshot: null })) }
    const storage = (event: StorageEvent) => {
      if (!current.current) return
      if (event.key === starPreferenceKey(current.current, mode)) setPreferences(parseStarPreferences(event.newValue))
      if (event.key === starVisibilityKey(current.current)) setVisible(event.newValue !== 'hidden')
    }
    window.addEventListener('online', refresh); window.addEventListener('offline', offline)
    window.addEventListener('focus', refresh)
    window.addEventListener('storage', storage); window.addEventListener('zenplay-profile-purchases-checked', refresh)
    return () => { active = false; current.current = null; unsubscribe(); window.removeEventListener('online', refresh); window.removeEventListener('offline', offline); window.removeEventListener('focus', refresh); window.removeEventListener('storage', storage); window.removeEventListener('zenplay-profile-purchases-checked', refresh) }
  }, [restore])
  const count = state.status === 'verified' ? state.snapshot?.starCount ?? 0 : 0
  const wear = (id: string) => {
    if (!state.account || state.status !== 'verified' || !unlockedForms(count).some(stage => stage.id === id)) return
    try {
      const key = starPreferenceKey(state.account, mode)
      const preferences = parseStarPreferences(localStorage.getItem(key)) ?? defaultStarPreferences
      const value = JSON.stringify({ ...preferences, worn: id })
      localStorage.setItem(key, value)
      if(!visible){localStorage.setItem(starVisibilityKey(state.account),'visible');setVisible(true);window.dispatchEvent(new StorageEvent('storage',{key:starVisibilityKey(state.account),newValue:'visible'}))}
      setPreferences({ ...preferences, worn: id }); setMessage('Your star is on your profile.')
      window.dispatchEvent(new StorageEvent('storage', { key, newValue: value }))
    } catch { setMessage('Your look could not be saved. Your collection is unchanged.') }
  }
  return { ...state, count, forms: unlockedForms(count), worn: wornStar(count, preferences.worn), visible, preferences, setting: ownedStarSetting(count, preferences.setting), productIds: state.snapshot?.entitlements.map(item => item.productId) ?? [], restore, wear, message, test: mode !== 'live' }
}
export type ProfileInventory = ReturnType<typeof useProfileInventory>
