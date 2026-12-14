import { useEffect, useState } from 'react'
import { usePersonalProgress } from '../progression/usePersonalProgress'
import { earnedProfileEmblems, profileEmblem } from './keepsakeModel'

const key = 'zenplay-profile-earned-emblem'
const changed = 'zenplay-profile-keepsake-changed'
export const useProfileKeepsake = () => {
  const { record, status } = usePersonalProgress()
  const read = () => { try { return localStorage.getItem(key) } catch { return null } }
  const [preferred, setPreferred] = useState<string | null>(read)
  const [message, setMessage] = useState('')
  useEffect(() => {
    const refresh = () => setPreferred(read())
    window.addEventListener('storage', refresh); window.addEventListener(changed, refresh)
    return () => { window.removeEventListener('storage', refresh); window.removeEventListener(changed, refresh) }
  }, [])
  const earned = status === 'available' ? earnedProfileEmblems(record) : []
  const selected = status === 'available' ? profileEmblem(record, preferred) : null
  const choose = (id: string | null) => {
    if (id && !earned.some(item => item.id === id)) return
    try {
      if (id) localStorage.setItem(key, id); else localStorage.removeItem(key)
      setPreferred(id); setMessage(id ? 'Earned emblem selected for your profile on this device.' : 'Profile emblem removed. Your earned emblems remain in your Cabinet.')
      window.dispatchEvent(new Event(changed))
    } catch { setMessage('Your emblem choice could not be saved on this device.') }
  }
  return { earned, selected, choose, message, status }
}
