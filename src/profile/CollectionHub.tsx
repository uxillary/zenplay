import { useState } from 'react'
import type { ProfileInventory } from './useProfileInventory'
import { bonusCollections } from './collection'
import { CollectionArtwork } from './CollectionArtwork'
import { StarArtwork, StarBadge } from '../stars/StarBadge'
import type { CSSProperties } from 'react'
import { starAccent } from '../stars/collection'
import { useRewards } from '../rewards/context'
import { rewards, equippedReward } from '../rewards/catalogue'
import { RewardPreview } from '../components/RewardPreview'
import { RoomIcon } from '../components/RoomIcon'
import { GameDialog } from '../components/GameDialog'
import { useProfileKeepsake } from '../stars/useProfileKeepsake'
import { AchievementEmblem } from '../components/AchievementEmblem'
import {StarPortrait} from '../stars/StarPortrait'
import {ProfileStarShelf} from './ProfileStarShelf'
import {starStories} from '../stars/presentation'
import {FormConstellation} from '../stars/FormConstellation'

export const CollectionHub = ({ name, onEdit, inventory }: { name?: string; onEdit: () => void; inventory: ProfileInventory }) => {
  const data = useRewards(), keepsake = useProfileKeepsake()
  const [filter, setFilter] = useState<'all' | 'purchased' | 'earned'>('all')
  const [inspect, setInspect] = useState<(typeof bonusCollections)[number] | null>(null)
  const [allForms, setAllForms] = useState(false)
  const owned = bonusCollections.filter(item => inventory.productIds.includes(item.id))
  const earned = data.status === 'available' ? rewards.filter(item => data.record?.entitlements[item.id]) : []
  const forms = allForms || inventory.forms.length <= 6 ? inventory.forms : [inventory.worn!, ...inventory.forms.filter(item => item.id !== inventory.worn?.id).slice(-5)].filter(Boolean)
  return <section className="zp-collection-hub" aria-label="Your collection hub">
    <header className="zp-hub-identity zp-profile-hero" tabIndex={-1} data-profile-star-setting={inventory.worn ? inventory.setting.id : undefined} data-signature-portrait={inventory.visible?inventory.worn?.id:undefined} style={inventory.preferences.accent && inventory.worn ? { '--star-accent': starAccent(inventory.worn) } as CSSProperties : undefined}>
      <div className={'zp-hub-avatar'+(inventory.worn&&inventory.visible?' zp-hub-avatar--jewel':'')} data-profile-avatar aria-hidden="true">{inventory.worn&&inventory.visible?<><StarPortrait key={inventory.worn.id} stage={inventory.worn} small/><FormConstellation count={inventory.count} worn={inventory.worn.id}/><span className="zp-hub-monogram">{name?.slice(0,1).toUpperCase()??'Z'}</span></>:name?.slice(0,1).toUpperCase()??'Z'}</div>
      <div className="zp-hub-name"><p>Your personal collection</p><h2 className="zp-star-name">{name ?? 'Make yourself at home'}{inventory.worn && inventory.visible ? <StarBadge count={inventory.count} worn={inventory.worn.id} /> : null}{keepsake.selected ? <span className="zp-hub-emblem zp-profile-earned" role="img" aria-label={`Earned emblem: ${keepsake.selected.title}`}><AchievementEmblem reference={keepsake.selected.artworkRef ?? `achievement/${keepsake.selected.id}`} earned /></span> : null}</h2><span>{inventory.worn&&inventory.visible?inventory.worn.name+' · '+starStories[inventory.worn.id]:'Your quiet corner.'}</span></div>
      <button type="button" className="zp-profile-edit" onClick={onEdit}>{name ? 'Edit profile' : 'Add your name'}<RoomIcon name="settings" /></button>
      <ProfileStarShelf key={'shelf/'+(inventory.account??'guest')} inventory={inventory} name={name} keepsake={keepsake.selected?.title}/>
      <div className="zp-hub-totals"><span><strong>{inventory.status === 'verified' ? inventory.forms.length : '—'}</strong> star forms</span><span><strong>{inventory.status === 'verified' ? owned.length : '—'}</strong> bonus collections</span><span><strong>{data.status === 'available' ? earned.length : '—'}</strong> earned accessories</span></div>
    </header>
    <nav className="zp-hub-shortcuts" aria-label="Your collection sections"><a href="#profile-collection"><RoomIcon name="star" />Collection</a><a href="#profile-showcase"><RoomIcon name="profile" />Public showcase</a><a href="#profile-private"><RoomIcon name="shield" />Private account</a></nav>
    <section id="profile-collection" tabIndex={-1} aria-labelledby="profile-collection-title">
      <div className="zp-hub-section-heading"><div><p className="zp-eyebrow">Yours to enjoy</p><h2 id="profile-collection-title">Your collection</h2></div><a href="/collections/">All accessories <RoomIcon name="arrow" /></a></div>
      <div className="zp-hub-filters" role="group" aria-label="Filter your collection">{(['all', 'purchased', 'earned'] as const).map(value => <button key={value} type="button" aria-pressed={filter === value} onClick={() => setFilter(value)}>{value === 'all' ? 'Everything' : value === 'purchased' ? 'Purchased extras' : 'Earned by playing'}</button>)}</div>
      {filter !== 'earned' ? <>
        <div className="zp-hub-inventory-status"><RoomIcon name="shield" /><p>{inventory.test ? 'Test collection · no real purchases. ' : ''}{inventory.status === 'guest' ? 'Sign in to see purchased extras. Earned accessories stay available below.' : inventory.status === 'checking' ? 'Checking your account collection…' : inventory.status === 'unavailable' ? 'Purchased extras could not be verified. Reconnect and check your collection; ownership has not been changed.' : 'Purchased extras checked with your account.'}</p>{inventory.account ? <button disabled={inventory.status === 'checking'} onClick={() => void inventory.restore()}>Check collection</button> : <a href="#profile-private">Sign in</a>}</div>
        {inventory.forms.length ? <section className="zp-hub-star-shelf" aria-label="Owned star forms"><div className="zp-hub-shelf-heading"><h3>Your star wardrobe</h3><span>{inventory.forms.length} unlocked forms</span></div><div className="zp-hub-stars" id="profile-owned-stars">{forms.map(stage => <button key={stage.id} type="button" aria-pressed={inventory.worn?.id === stage.id} onClick={() => inventory.wear(stage.id)}><StarArtwork stage={stage} /><strong>{stage.name}</strong><span>{inventory.worn?.id === stage.id ? '✓ Wearing' : 'Wear this form'}</span></button>)}</div>{inventory.forms.length > 6 ? <button className="zp-hub-more" type="button" aria-expanded={allForms} aria-controls="profile-owned-stars" onClick={() => setAllForms(!allForms)}>{allForms ? 'Show fewer forms' : `See all ${inventory.forms.length} owned forms`}</button> : null}<p role="status">{inventory.message}</p></section> : null}
        {owned.length ? <div className="zp-hub-bonus-grid">{owned.map(item => <button className="zp-hub-bonus-card" key={item.id} onClick={() => setInspect(item)}><CollectionArtwork kind={item.kind} /><span className="zp-hub-owned">✓ Owned</span><strong>{item.name}</strong><span>{item.detail}</span><span className="zp-hub-card-action">See your collection <RoomIcon name="arrow" /></span></button>)}</div> : inventory.status === 'verified' && !inventory.forms.length ? <div className="zp-hub-empty"><RoomIcon name="star" /><div><h3>Your extras will feel at home here.</h3><p>No purchased extras are confirmed for this account. There’s plenty to collect just by playing.</p></div></div> : null}
      </> : null}
      {filter !== 'purchased' ? <section className="zp-hub-earned" aria-label="Earned game accessories"><div className="zp-hub-shelf-heading"><h3>Made by playing</h3><span>Always free</span></div>{earned.length ? <div className="zp-hub-rewards">{earned.map(item => {
        const equipped = equippedReward(data.record, item.slot)?.id === item.id
        return <button key={item.id} type="button" aria-pressed={equipped} disabled={data.busy} onClick={() => void data.equip(item.slot, equipped ? null : item.id)}><RewardPreview reward={item} compact /><strong>{item.name}</strong><span>{equipped ? '✓ Equipped' : 'Equip accessory'}</span></button>
      })}</div> : <div className="zp-hub-empty"><RoomIcon name="cards" /><div><h3>A first game. A first keepsake.</h3><p>{data.status === 'loading' ? 'Opening your earned accessories…' : data.status === 'unavailable' ? 'Your earned accessories could not be read. Try again later.' : 'Finish games at your own pace to discover free card backs, tables and puzzle papers.'}</p><a href="/">Find a game <RoomIcon name="arrow" /></a></div></div>}{data.message ? <p role="status">{data.message}</p> : null}</section> : null}
    </section>
    {inspect ? <GameDialog title={inspect.name} onDismiss={() => setInspect(null)}><CollectionArtwork kind={inspect.kind} /><p>{inspect.detail}</p><p>Verified with your account. Your purchase records and order references stay private.</p><a className="zen-game-button" href="/games/solitaire/">Open Solitaire appearance controls</a><button className="zen-game-button" onClick={() => setInspect(null)}>Back to collection</button></GameDialog> : null}
  </section>
}
