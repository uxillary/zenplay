import { useEffect, useState } from 'react'
import { shouldHandleLinkClick, type AppNavigation } from '../app/navigation'
import { gameCatalogue } from '../app/gameCatalogue'
import { journalDate } from '../progression/journal'
import { useRewards } from '../rewards/context'
import { equippedReward, rewards, rewardProgress, rewardSlots, slotName, type Reward } from '../rewards/catalogue'
import { RewardPreview } from './RewardPreview'
import { GameDialog } from './GameDialog'
import { ProgressMarks } from './ProgressMarks'
import { accessoryRequirement, rewardPlayTarget } from '../progression/presentation'

type Props = { onNavigate: (navigation: AppNavigation) => void; onReady?: () => void; onDefaults: () => void }
export const RewardCollections = ({ onNavigate, onReady, onDefaults }: Props) => {
  const data = useRewards()
  const [filter, setFilter] = useState('all'), [detail, setDetail] = useState<Reward | null>(null)
  const owned = rewards.filter(reward => data.record?.entitlements[reward.id])
  const equipped = rewardSlots.flatMap(slot => equippedReward(data.record, slot) ?? [])
  const recent = [...owned].sort((a, b) => Date.parse(data.record!.entitlements[b.id].unlockedAt) - Date.parse(data.record!.entitlements[a.id].unlockedAt)).slice(0, 3)
  useEffect(() => { onReady?.() }, [onReady])
  const link = (screen: 'home' | 'achievements' | 'journal' | 'collections') => (event: React.MouseEvent<HTMLAnchorElement>) => { if (shouldHandleLinkClick(event)) { event.preventDefault(); onNavigate({ screen, gameId: null }) } }
  const item = (reward: Reward) => {
    const entitlement = data.record?.entitlements[reward.id], isEquipped = equipped.some(item => item.id === reward.id)
    const progress = rewardProgress(data.record, reward)
    return <li className="zp-reward-object" key={reward.id} data-reward-object={reward.id}>
      <button type="button" className="zp-reward-inspect" onClick={() => setDetail(reward)} aria-label={`Preview ${reward.name}. ${isEquipped ? 'Equipped' : entitlement ? 'Owned' : 'To collect'}`}><RewardPreview reward={reward} /></button>
      <div className="zp-reward-object-copy"><div className="zp-reward-title"><h3><button type="button" onClick={() => setDetail(reward)}>{reward.name}</button></h3><span className={`zp-ownership ${isEquipped ? 'is-equipped' : ''}`}>{data.status !== 'available' ? '—' : isEquipped ? '✓ In use' : entitlement ? '✓ Owned' : 'To collect'}</span></div>
        {!entitlement ? <div className="zp-reward-unlock"><p>{accessoryRequirement(reward.id)}</p>{data.status === 'available' ? <ProgressMarks value={progress.value} target={progress.target} label={`${reward.name} progress`} /> : <span>Progress unavailable</span>}</div> : null}
        <div className="zp-reward-actions"><button type="button" data-equip-reward={reward.id} disabled={data.busy || data.status !== 'available' || !entitlement} onClick={() => void data.equip(reward.slot, isEquipped ? null : reward.id)}>{isEquipped ? 'Use free appearance' : 'Equip'}</button><button type="button" onClick={() => setDetail(reward)}>Details <span aria-hidden="true">↗</span></button></div>
      </div>
    </li>
  }
  const progress = detail ? rewardProgress(data.record, detail) : null
  const playTarget = detail ? rewardPlayTarget(detail, data.record) : null
  return <div className="zp-personal zp-rewards">
    <nav className="zp-personal-nav" aria-label="Your personal games room"><a href="/" onClick={link('home')}>← Games room</a><span>ZENPLAY <span aria-hidden="true">✦</span> PERSONAL COLLECTIONS</span><div><a href="/achievements/" onClick={link('achievements')}>Cabinet</a><a href="/journal/" onClick={link('journal')}>Journal</a><a href="/collections/" aria-current="page" onClick={link('collections')}>Collections</a></div></nav>
    <header className="zp-personal-heading zp-rewards-heading"><div><h1 data-screen-heading tabIndex={-1}>Your collections<span aria-hidden="true">.</span></h1><p className="zp-personal-count" role="status">{data.status === 'available' ? `${owned.length} of ${rewards.length} collected · ${equipped.length} in use` : data.status === 'loading' ? 'Opening your collections…' : 'Your collection can’t be opened.'}</p></div><RewardPreview reward={equipped[0] ?? rewards[0]} /></header>
    {data.status === 'unavailable' ? <p role="status" className="zp-personal-notice">Your saved records are kept. Equipping is unavailable.</p> : null}
    {data.message ? <p role="status" className="zp-reward-message">{data.message}</p> : null}
    <div className="zp-cabinet-tools" role="group" aria-label="Accessory collection filter">{[['all', 'All accessories'], ['owned', 'Collected'], ['locked', 'To discover'], ['equipped', 'In use']].map(([value, label]) => <button type="button" key={value} aria-pressed={filter === value} onClick={() => setFilter(value)}>{label}</button>)}</div>
    {recent.length && filter === 'all' ? <aside className="zp-reward-recent"><p className="zp-eyebrow">Latest additions</p><div>{recent.map(reward => <button key={reward.id} type="button" onClick={() => setDetail(reward)}><RewardPreview reward={reward} compact /><span>{reward.name} <span aria-hidden="true">↗</span></span></button>)}</div></aside> : null}
    {rewardSlots.map(slot => {
      const items = rewards.filter(reward => reward.slot === slot && (filter === 'all' || filter === 'owned' && data.record?.entitlements[reward.id] || filter === 'locked' && !data.record?.entitlements[reward.id] || filter === 'equipped' && equipped.some(item => item.id === reward.id)))
      return items.length ? <section className="zp-reward-shelf" key={slot} aria-label={slotName[slot]}><div className="zp-personal-section-title"><h2>{slotName[slot]}</h2>{slot === 'puzzle-paper' ? <span>Sudoku · Word Search</span> : null}</div><ul>{items.map(item)}</ul></section> : null
    })}
    {filter === 'owned' && !owned.length || filter === 'equipped' && !equipped.length ? <div className="zp-personal-empty"><h2>{filter === 'owned' ? 'Your collection begins with a game.' : 'Make yourself at home.'}</h2><p>{filter === 'owned' ? 'Choose a game you enjoy. Your first accessories are never far away.' : 'Collected accessories can be equipped here, or in the game’s appearance controls.'}</p></div> : null}
    <footer className="zp-reward-restore"><p className="zp-reward-note">Classic, Heritage and existing free appearances stay free.</p><button type="button" className="zen-game-button" disabled={data.busy || data.status !== 'available'} onClick={async () => { if (await data.clear()) onDefaults() }}>Restore appearance defaults</button></footer>
    <details className="zp-record-help"><summary>Collection help</summary><p>These accessories are earned through play. Classic and Heritage are free collections. Restore defaults removes equipped accessories and keeps your collection. High contrast uses the accessible presentation while keeping your choices. Reset progression in Settings removes earned accessories. Clearing browser site data removes locally saved earned ownership.</p><p>Purchased collections are separate account records, never local progression. <a href="/support/">Check account / restore purchases</a> verifies them online. No premium collections are for sale yet.</p></details>
    {detail && progress ? <GameDialog id="reward-detail" title={detail.name} description={detail.description} focusHeading onDismiss={() => setDetail(null)}><div className="zp-reward-detail"><RewardPreview reward={detail} /><div><p>{progress.description}</p>{detail.id === 'blueprint-paper' ? <p className="zp-reward-note">Free play: Fifteen, Pairs or Flags.</p> : null}{data.status === 'available' ? <ProgressMarks value={progress.value} target={progress.target} label={`${detail.name} progress`} /> : <p>Ownership unavailable.</p>}<p>{data.record?.entitlements[detail.id] ? `✓ Owned · ${data.record.entitlements[detail.id].recognisedFromHistory ? 'added' : 'unlocked'} ${journalDate(data.record.entitlements[detail.id].unlockedAt, true)}` : 'No time limit.'}</p><p className="zp-reward-note">{detail.games.map(id => gameCatalogue.find(game => game.id === id)!.name).join(' · ')}</p></div></div><details className="zp-record-help"><summary>About this accessory</summary><p>Changes appearance only. The preview uses the same material as your game; high contrast keeps the accessible presentation.</p>{data.record?.entitlements[detail.id]?.recognisedFromHistory ? <p>Added from your earlier recorded accomplishments. The date shows when this accessory became available here.</p> : null}</details><div className="zp-personal-dialog-actions"><button type="button" className="zen-game-button" disabled={data.busy || data.status !== 'available' || !data.record?.entitlements[detail.id] || equippedReward(data.record, detail.slot)?.id === detail.id} onClick={() => void data.equip(detail.slot, detail.id)}>{equippedReward(data.record, detail.slot)?.id === detail.id ? 'Equipped' : 'Equip'}</button><button type="button" className="zen-game-button" onClick={() => setDetail(null)}>Return to collections</button><a className="zen-game-button" href={playTarget!.href}>{playTarget!.label}</a></div>{data.message ? <p role="status">{data.message}</p> : null}</GameDialog> : null}
  </div>
}
