import { useState } from 'react'
import type { Achievement } from '../progression/catalogue'
import { ProfileLook } from './ProfileLook'
import { starStages } from './model'
import { settingById } from './presentation'
import { createSavedLook, lookAvailable, lookMinimum, lookName, lookSlots, type SavedStarLook, type StarLookDraft } from './lookbook'

type Props = {
  count: number; checked: boolean; looks: SavedStarLook[]; candidate: StarLookDraft; purchasePreview: boolean
  name?: string; keepsake?: Achievement | null
  onChange: (looks: SavedStarLook[]) => boolean; onWear: (look: SavedStarLook) => boolean
}
export const SavedLooks = ({ count, checked, looks, candidate, purchasePreview, name, keepsake, onChange, onWear }: Props) => {
  const [draftNames, setDraftNames] = useState<Record<string, string>>({})
  const [message, setMessage] = useState('')
  const canSave = checked && !purchasePreview && lookAvailable(count, candidate)
  const save = (id: string) => {
    if (!canSave) return
    const look = createSavedLook(count, id, draftNames[id] ?? looks.find(look => look.id === id)?.name ?? '', candidate)
    if (!look) return
    setMessage(onChange([...looks.filter(previous => previous.id !== id), look]) ? `${look.name} saved on this device.` : 'Your look could not be saved. Please check device storage.')
  }
  return <section className="zp-stars-lookbook" data-star-lookbook aria-labelledby="saved-jewel-looks-title"><header><h3 id="saved-jewel-looks-title">A look for every mood.</h3><span>{looks.length} / 3</span></header>
    <p>Three favourite combinations, saved on this device. Free to wear.</p>
    {!canSave ? <p>{purchasePreview ? 'Leave the purchase preview to save your current look.' : !checked ? 'Reconnect to verify your collection before saving or wearing a look.' : 'This preview includes a locked form or setting. Return to your collection to save your current look.'}</p> : null}
    <div className="zp-stars-saved-looks">{lookSlots.map((id, index) => {
      const look = looks.find(look => look.id === id)
      const available = !!look && checked && lookAvailable(count, look)
      const title = draftNames[id] ?? look?.name ?? ''
      return <section key={id} data-saved-look={id} aria-label={`Saved look ${index + 1}`}>
        {look ? <><ProfileLook stage={starStages.find(stage => stage.id === look.stage) ?? null} count={available ? count : undefined} setting={settingById(look.setting)} name={name} keepsake={keepsake} label={look.name} preview />
          <p className="zp-stars-look-state">{available ? 'Available to wear' : !checked ? 'Verification needed' : `Needs ${lookMinimum(look)} verified stars`}</p>
          <button className="zp-stars-buy" disabled={!available} data-wear-saved-look onClick={() => { if (available) { setMessage(onWear(look) ? `${look.name} is now your look.` : 'Your look could not be applied. Check your current collection and device storage.') } }}>Wear this look</button></> : <div className="zp-stars-empty-look"><span aria-hidden="true">✧</span><strong>Look {index + 1}</strong><p>A place for a favourite combination.</p></div>}
        <label htmlFor={`saved-look-name-${id}`}>Name this look<input id={`saved-look-name-${id}`} value={title} maxLength={24} placeholder={starStages.find(stage => stage.id === candidate.stage)?.name ?? 'Quiet profile'} onChange={event => setDraftNames(previous => ({...previous,[id]:event.target.value}))} /></label>
        <div className="zp-stars-saved-actions"><button className="zp-stars-text-button" disabled={!canSave} data-save-look onClick={() => save(id)}>{look ? 'Replace with this look' : 'Save this look'}</button>{look ? <><button className="zp-stars-text-button" disabled={!lookName(title) || lookName(title) === look.name} data-rename-look onClick={() => { setMessage(onChange(looks.map(item => item.id === id ? {...item,name:lookName(title)} : item)) ? 'Saved look renamed.' : 'Your look could not be renamed.') }}>Rename</button><button className="zp-stars-text-button" data-remove-look onClick={() => { if (onChange(looks.filter(item => item.id !== id))) { setDraftNames(previous => ({...previous,[id]:''})); setMessage('Saved look removed. Your current appearance and collection are unchanged.') } else setMessage('Your saved look could not be removed.') }}>Remove saved look</button></> : null}</div>
      </section>
    })}</div>
    <p role="status" className="zp-stars-small">{message}</p>
  </section>
}
