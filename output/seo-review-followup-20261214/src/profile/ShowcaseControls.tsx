import { useEffect, useRef, useState } from 'react'
import { accountService } from '../sync/browser'
import { GameDialog } from '../components/GameDialog'
import { RoomIcon } from '../components/RoomIcon'
import { publicCollection, validateShowcaseSettings, type ShowcaseSettings } from './collection'
import type { ProfileInventory } from './useProfileInventory'
import { publicShowcasesEnabled, publishShowcase, readOwnShowcase, unpublishShowcase, type OwnShowcase } from './showcaseBrowser'
import { ShowcaseCard } from './PublicShowcase'

export const ShowcaseControls = ({ name, inventory }: { name?: string; inventory: ProfileInventory }) => {
  const [account, setAccount] = useState<string | null>(null)
  const [draft, setDraft] = useState<ShowcaseSettings>({ displayName: name ?? '', showStars: false, showCollections: false, wornStar: null })
  const [server, setServer] = useState<{ account: string; data: OwnShowcase | null } | null>(null)
  const [consent, setConsent] = useState(false), [preview, setPreview] = useState(false), [busy, setBusy] = useState(false), [message, setMessage] = useState('')
  const current = useRef<string | null>(null), revision = useRef(0)
  useEffect(() => {
    let active = true, notified = false
    const update = (id: string | null) => {
      if (!active) return
      current.current = id; setAccount(id); setServer(null); setConsent(false); setBusy(false); setPreview(false); setMessage('')
      const request = ++revision.current
      // A new account never inherits another account's public sharing selection.
      setDraft({ displayName: name ?? '', showStars: false, showCollections: false, wornStar: null })
      if (id && publicShowcasesEnabled) void readOwnShowcase().then(data => {
        if (active && current.current === id && request === revision.current) { setServer({ account: id, data }); if (data) setDraft({ displayName: data.displayName, showStars: data.showStars, showCollections: data.showCollections, wornStar: data.wornStar }) }
      }).catch(() => { if (active && current.current === id && request === revision.current) setMessage('Visibility could not be checked. Reconnect before making changes.') })
    }
    const unsubscribe = accountService.subscribeToAuthChanges(user => { notified = true; update(user?.id ?? null) })
    void Promise.resolve().then(() => accountService.configured ? accountService.getCurrentUser() : null).then(user => { if (!notified) update(user?.id ?? null) }).catch(() => update(null))
    return () => { active = false; current.current = null; unsubscribe() }
  }, [name])
  const known = server?.account === account ? server : null
  const published = known?.data?.published === true
  const settings = { ...draft, wornStar: inventory.preferences.worn && inventory.worn?.id === inventory.preferences.worn ? inventory.preferences.worn : null }
  const canPublishInventory = !draft.showStars && !draft.showCollections || inventory.status === 'verified' && !inventory.test && inventory.account === account
  const change = (value: Partial<ShowcaseSettings>) => { setDraft(previous => ({ ...previous, ...value })); setConsent(false) }
  const save = async (hide = false) => {
    if (!account || !publicShowcasesEnabled || busy || !hide && (!consent || !canPublishInventory || !validateShowcaseSettings(settings))) return
    const id = account, request = ++revision.current
    setBusy(true); setMessage('')
    try {
      if (hide) await unpublishShowcase()
      const data = hide ? known?.data ? { ...known.data, published: false } : null : await publishShowcase(settings)
      if (current.current === id && request === revision.current) { setServer({ account: id, data }); setConsent(false); setMessage(hide ? 'Your showcase is private. The public link no longer displays your collection.' : 'Your chosen collection is now public. You can make it private here at any time.') }
    } catch (error) { if (current.current === id && request === revision.current) setMessage((error as Error).message) }
    finally { if (current.current === id && request === revision.current) setBusy(false) }
  }
  const showcase = publicCollection('', { ...settings, displayName: draft.displayName.trim() || name || 'Your name' }, inventory.test ? 0 : inventory.count, inventory.test ? [] : inventory.productIds)
  return <section id="profile-showcase" tabIndex={-1} className="zp-hub-sharing" aria-labelledby="profile-showcase-title">
    <div className="zp-hub-section-heading"><div><p className="zp-eyebrow">Share a little of your world</p><h2 id="profile-showcase-title">Your public showcase</h2></div><span className="zp-hub-visibility"><RoomIcon name="shield" />{!publicShowcasesEnabled ? 'Sharing unavailable' : !account || known && !published ? 'Private' : published ? 'Public' : 'Checking visibility'}</span></div>
    <p>Choose a public name and the extras visitors can see. Your account, receipts, spending, game saves and settings stay private.</p>
    {!publicShowcasesEnabled ? <p className="zp-hub-sharing-note">Public sharing isn’t enabled in this build. You can preview a showcase without publishing it.</p> : null}
    <div className="zp-hub-sharing-fields"><label>Public display name<input id="showcase-name" value={draft.displayName} onChange={event => change({ displayName: event.target.value })} minLength={2} maxLength={32} autoComplete="off" placeholder="Choose a name to share" aria-describedby="showcase-name-help" aria-invalid={draft.displayName.length > 0 && !validateShowcaseSettings(settings)} /><small id="showcase-name-help">Use a nickname of 2–32 characters; keep contact details private.</small></label>
    <fieldset><legend>On my public showcase</legend><label><input id="showcase-stars" type="checkbox" checked={draft.showStars} onChange={event => change({ showStars: event.target.checked })} />My signature star</label><label><input id="showcase-collections" type="checkbox" checked={draft.showCollections} onChange={event => change({ showCollections: event.target.checked })} />My purchased collections</label></fieldset></div>
    <p className="zp-hub-sharing-small">Your chosen categories stay up to date as your verified collection changes. Test extras, earned records and private purchase details are excluded. Anyone with the link can view a published showcase; search indexing is disabled.</p>
    {publicShowcasesEnabled && !canPublishInventory ? <p className="zp-hub-sharing-small">Check your live collection before publishing these extras.</p> : null}
    <div className="zp-hub-sharing-actions"><button className="zen-game-button" type="button" onClick={() => setPreview(true)}>Preview as a visitor <RoomIcon name="profile" /></button>
      {publicShowcasesEnabled ? <><label className="zp-hub-consent"><input id="showcase-consent" type="checkbox" checked={consent} onChange={event => setConsent(event.target.checked)} />I want to publish this name and my selected extras for anyone with the link.</label><button className="zen-game-button zen-game-button--primary" disabled={!account || !known || busy || !consent || !canPublishInventory || !validateShowcaseSettings(settings)} onClick={() => void save()}>{busy ? 'Saving…' : published ? 'Update public showcase' : 'Publish my showcase'}</button>{published ? <button className="zen-game-button" disabled={busy} onClick={() => void save(true)}>Make private</button> : null}</> : <button className="zen-game-button" disabled>Publishing not available yet</button>}
    </div>
    {published && known?.data ? <a className="zp-hub-public-link" href={`/profile/?showcase=${known.data.slug}`}>View my public collection <RoomIcon name="arrow" /></a> : null}
    {message ? <p role="status">{message}</p> : null}
    {preview ? <GameDialog title="Public showcase preview" onDismiss={() => setPreview(false)} focusHeading><ShowcaseCard showcase={showcase} preview /><p>Only this preview is shown. No account or payment details are included.</p><button className="zen-game-button" onClick={() => setPreview(false)}>Back to my profile</button></GameDialog> : null}
  </section>
}
