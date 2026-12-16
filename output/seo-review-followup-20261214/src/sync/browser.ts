import { createBrowserAccountService, getBrowserSupabaseClient } from '../lib/supabaseAccountService.ts'
import { readContinuityState, writeContinuityState } from '../persistence/database.ts'
import { applyLocal, captureLocal, type Capture } from './browserData.ts'
import { ContinuityService, type Checkpoint, type SyncState } from './service.ts'
import { supabaseTransport } from './transport.ts'
import { emptyDocument, type SyncTransport } from './contracts.ts'
import { audio } from '../audio/service.ts'
import { AUDIO_KEY, parseAudioPreferences } from '../audio/preferences.ts'
import { cloudSyncEnabledForRuntime } from './availability.ts'

// One auth client and coordinator for the application, independent of Profile mounting.
export const accountService = createBrowserAccountService()
export const cloudSyncEnabled = cloudSyncEnabledForRuntime(import.meta.env.DEV, import.meta.env.VITE_ACCOUNT_PREVIEW, import.meta.env.VITE_ACCOUNT_SYNC_ENABLED)
const client = getBrowserSupabaseClient()
const unavailable: SyncTransport = { async read() { throw Error('Accounts unavailable') }, async compareAndSet() { throw Error('Accounts unavailable') } }
const port = {
  owner: () => readContinuityState<string>('owner'),
  bind: (owner: string) => writeContinuityState('owner', owner),
  checkpoint: (owner: string) => readContinuityState<Checkpoint>(`checkpoint/${owner}`),
  async capture() { const token = await captureLocal(); return { token, document: token.document } },
  apply: (token: Capture, document: Parameters<typeof applyLocal>[1]) => applyLocal(token, document),
  commit: (owner: string, checkpoint: Checkpoint) => writeContinuityState(`checkpoint/${owner}`, checkpoint),
}
export const continuity = new ContinuityService(port, cloudSyncEnabled && client ? supabaseTransport(client) : unavailable, () => navigator.onLine)
const listeners = new Set<(state: SyncState) => void>()
continuity.onChange = state => { for (const listener of listeners) listener(state) }
export const subscribeContinuity = (listener: (state: SyncState) => void) => { listeners.add(listener); return () => { listeners.delete(listener) } }
let currentUser: string | undefined
export const observeAccounts = () => {
  if (!cloudSyncEnabled || !accountService.configured) return () => {}
  let active = true, changed = false
  const update = (id?: string) => { currentUser = id; void continuity.authenticate(id).catch(() => {}) }
  const unsubscribe = accountService.subscribeToAuthChanges(user => { changed = true; if (active) update(user?.id) })
  void accountService.getCurrentUser().then(user => { if (active && !changed) update(user?.id) }).catch(() => {})
  return () => { active = false; unsubscribe() }
}
export const syncWhenSafe = async () => {
  if (!cloudSyncEnabled) return
  if (continuity.state.status === 'conflict') return
  // Cross-tab serialisation is additional protection; local and remote CAS remain authoritative.
  if (navigator.locks) await navigator.locks.request('zenplay-continuity', { ifAvailable: true }, async lock => { if (lock) await continuity.sync() })
  else await continuity.sync()
}
export const refreshSyncedPreferences = () => { audio.update(parseAudioPreferences(localStorage.getItem(AUDIO_KEY))) }
export const startSeparateWorkspace = async () => {
  if (!cloudSyncEnabled) throw Error('Cloud saves are not available in this release.')
  const user = currentUser
  if (!user) throw Error('Sign in first.')
  continuity.setPaused(true)
  const captured = await captureLocal(), previous = await port.owner()
  // Saved locally by account identity, never uploaded to another account.
  await writeContinuityState(`workspace/${previous ?? 'guest'}`, { document: captured.document, profile: localStorage.getItem('zenplay-local-profile') })
  const target = await readContinuityState<{ document: typeof captured.document; profile: string | null }>(`workspace/${user}`)
  if (user !== currentUser) throw Error('The account changed. Try again.')
  await applyLocal(captured, target?.document ?? emptyDocument(), user)
  if (target?.profile) localStorage.setItem('zenplay-local-profile', target.profile)
  else localStorage.removeItem('zenplay-local-profile')
  window.location.reload()
}
export const exportPlayerData = async () => {
  const capture = await captureLocal(), owner = await port.owner(), checkpoint = owner ? await port.checkpoint(owner) : undefined
  const blob = new Blob([JSON.stringify({ format: 'zenplay-player-export', version: 1, exportedAt: new Date().toISOString(), local: capture.document,
    synchronised: checkpoint?.base, pendingChoices: continuity.state.conflicts, lastSync: checkpoint?.lastSync, localProfile: localStorage.getItem('zenplay-local-profile'), note: 'Earned cosmetics are local gameplay records, never proof of purchase.' }, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob), link = document.createElement('a')
  link.href = url; link.download = 'zenplay-progress.json'; link.click(); setTimeout(() => URL.revokeObjectURL(url), 1000)
}
