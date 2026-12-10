import { useEffect, useState } from 'react'
import { shouldHandleLinkClick, type AppNavigation } from '../app/navigation'
import { gameCatalogue } from '../app/gameCatalogue'
import { journalDate } from '../progression/journal'
import { useRewards } from '../rewards/context'
import { equippedReward, rewards, rewardProgress, rewardSlots, slotName, type Reward } from '../rewards/catalogue'
import { RewardPreview } from './RewardPreview'
import { GameDialog } from './GameDialog'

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
      <div className="zp-reward-object-copy"><p className="zp-eyebrow">{isEquipped ? 'In your games room' : entitlement ? 'Yours to enjoy' : 'Something to look forward to'}</p><h3><button type="button" onClick={() => setDetail(reward)}>{reward.name}</button></h3><p>{reward.description}</p>
        <p className="zp-reward-requirement">{progress.description}</p><p className="zp-reward-progress">{data.status === 'available' ? entitlement ? `${entitlement.recognisedFromHistory ? 'Added from existing records' : 'Unlocked'} · ${journalDate(entitlement.unlockedAt, true)}` : `${progress.value} of ${progress.target} recorded` : data.status === 'loading' ? 'Opening your collection…' : 'Local ownership unavailable'}</p>
        <div className="zp-reward-actions"><button type="button" data-equip-reward={reward.id} disabled={data.busy || data.status !== 'available' || !entitlement || isEquipped} onClick={() => void data.equip(reward.slot, reward.id)}>{isEquipped ? 'Equipped ✓' : entitlement ? 'Equip' : 'To collect'}</button><button type="button" onClick={() => setDetail(reward)}>A closer look <span aria-hidden="true">↗</span></button></div>
      </div>
    </li>
  }
  const progress = detail ? rewardProgress(data.record, detail) : null
  return <div className="zp-personal zp-rewards">
    <nav className="zp-personal-nav" aria-label="Your personal games room"><a href="/" onClick={link('home')}>← Games room</a><span>ZENPLAY <span aria-hidden="true">✦</span> PERSONAL COLLECTIONS</span><div><a href="/achievements/" onClick={link('achievements')}>Cabinet</a><a href="/journal/" onClick={link('journal')}>Journal</a><a href="/collections/" aria-current="page" onClick={link('collections')}>Collections</a></div></nav>
    <header className="zp-personal-heading zp-rewards-heading"><div><p className="zp-eyebrow">Well earned. Entirely your own.</p><h1 data-screen-heading tabIndex={-1}>A room with your name on it<span aria-hidden="true">.</span></h1><p>Fine cards. Favourite cloths. A little character at your table.</p><p className="zp-personal-count" role="status">{data.status === 'available' ? `${owned.length} of ${rewards.length} accessories collected · ${equipped.length} in use` : data.status === 'loading' ? 'Opening your collections…' : 'Local ownership could not be read or updated.'}</p></div><RewardPreview reward={equipped[0] ?? rewards[0]} /></header>
    <p className="zp-reward-note">Every accessory is a change of scenery. Game rules, saves and accessibility stay yours. Classic, Heritage and all existing free appearances are always available.</p>
    {data.status === 'unavailable' ? <p role="status" className="zp-personal-notice">Local storage is unavailable or uses an unsupported version. Existing records are kept; equipping is unavailable.</p> : null}
    {data.message ? <p role="status" className="zp-reward-message">{data.message}</p> : null}
    <div className="zp-cabinet-tools" role="group" aria-label="Accessory collection filter">{[['all', 'All accessories'], ['owned', 'Collected'], ['locked', 'To discover'], ['equipped', 'In use']].map(([value, label]) => <button type="button" key={value} aria-pressed={filter === value} onClick={() => setFilter(value)}>{label}</button>)}</div>
    {recent.length && filter === 'all' ? <aside className="zp-reward-recent"><p className="zp-eyebrow">Latest additions</p><div>{recent.map(reward => <button key={reward.id} type="button" onClick={() => setDetail(reward)}>{reward.name} <span aria-hidden="true">↗</span></button>)}</div></aside> : null}
    {rewardSlots.map(slot => {
      const items = rewards.filter(reward => reward.slot === slot && (filter === 'all' || filter === 'owned' && data.record?.entitlements[reward.id] || filter === 'locked' && !data.record?.entitlements[reward.id] || filter === 'equipped' && equipped.some(item => item.id === reward.id)))
      return items.length ? <section className="zp-reward-shelf" key={slot} aria-label={slotName[slot]}><div className="zp-personal-section-title"><h2>{slotName[slot]}</h2><span>{slot === 'puzzle-paper' ? 'Sudoku & Word Search' : slot === 'mahjong-surface' ? 'Familiar ivory, a new setting' : 'For every Classic or Heritage hand'}</span></div><ul>{items.map(item)}</ul></section> : null
    })}
    {filter === 'owned' && !owned.length || filter === 'equipped' && !equipped.length ? <div className="zp-personal-empty"><h2>{filter === 'owned' ? 'Your collection begins with a game.' : 'Make yourself at home.'}</h2><p>{filter === 'owned' ? 'Choose a game you enjoy. Your first accessories are never far away.' : 'Collected accessories can be equipped here, or in the game’s appearance controls.'}</p></div> : null}
    <footer className="zp-reward-restore"><div><h2>A familiar starting point.</h2><p>Restore the free default backs, surfaces and paper. Your collected accessories stay yours.</p><small>Resetting progression in Settings removes earned accessories and equipment. Clearing browser site data deletes all local ownership.</small></div><button type="button" className="zen-game-button" disabled={data.busy || data.status !== 'available'} onClick={async () => { if (await data.clear()) onDefaults() }}>Restore appearance defaults</button></footer>
    {detail && progress ? <GameDialog id="reward-detail" title={detail.name} description={detail.description} focusHeading onDismiss={() => setDetail(null)}><div className="zp-reward-detail"><RewardPreview reward={detail} /><div><p className="zp-eyebrow">{slotName[detail.slot]}</p><p>{progress.description}</p><p>{data.status !== 'available' ? 'Ownership unavailable.' : data.record?.entitlements[detail.id] ? `Owned. ${data.record.entitlements[detail.id].recognisedFromHistory ? 'Added from supported existing records on' : 'Unlocked'} ${journalDate(data.record.entitlements[detail.id].unlockedAt)}.` : `${progress.value} of ${progress.target} recorded. No time limit.`}</p><p className="zp-reward-note">For {detail.games.map(id => gameCatalogue.find(game => game.id === id)!.name).join(' and ')}. Preview uses the same artwork and material as the game. High contrast keeps the accessible presentation.</p></div></div><div className="zp-personal-dialog-actions"><button type="button" className="zen-game-button" disabled={data.busy || data.status !== 'available' || !data.record?.entitlements[detail.id] || equippedReward(data.record, detail.slot)?.id === detail.id} onClick={() => void data.equip(detail.slot, detail.id)}>{equippedReward(data.record, detail.slot)?.id === detail.id ? 'Equipped' : 'Equip appearance'}</button><button type="button" className="zen-game-button" onClick={() => setDetail(null)}>Return to collections</button><a className="zen-game-button" href={gameCatalogue.find(game => game.id === detail.games[0])!.target}>Play {gameCatalogue.find(game => game.id === detail.games[0])!.name}</a></div>{data.message ? <p role="status">{data.message}</p> : null}</GameDialog> : null}
  </div>
}
