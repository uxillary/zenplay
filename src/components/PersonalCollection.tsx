import { useEffect, useState } from 'react'
import { gameCatalogue } from '../app/gameCatalogue'
import { shouldHandleLinkClick, type AppNavigation } from '../app/navigation'
import { achievementCategory, achievementEvidence, achievementProgress, achievements, isAchievementEarned, type Achievement, type AchievementCategory } from '../progression/catalogue'
import { collectionSummary, gameName, journalDate } from '../progression/journal'
import { usePersonalProgress } from '../progression/usePersonalProgress'
import type { ProgressionRecord } from '../progression/types'
import { PlayingJournal } from './PlayingJournal'
import { AchievementEmblem } from './AchievementEmblem'
import { GameDialog } from './GameDialog'
import { ProgressMarks } from './ProgressMarks'
import { emblemName } from '../progression/presentation'

type Props = { view: 'achievements' | 'journal'; onNavigate: (navigation: AppNavigation) => void; onReady?: () => void }
const categories: AchievementCategory[] = ['First pleasures', 'At the games table', 'A little exploration', 'Your own progress', 'The Daily Table']
const progressOf = (record: ProgressionRecord | null, achievement: Achievement) => Math.min(achievement.requirement.target, Math.max(record?.achievements[achievement.id]?.progress ?? 0, record ? achievementProgress(record, achievement.requirement) : 0))

export const PersonalCollection = ({ view, onNavigate, onReady }: Props) => {
  const data = usePersonalProgress()
  const [filter, setFilter] = useState('all')
  const [selected, setSelected] = useState<string | null>(null)
  const summary = collectionSummary(data.record)
  const detail = achievements.find(achievement => achievement.id === selected)
  const detailGameId = detail && 'gameId' in detail.requirement ? detail.requirement.gameId : undefined
  const detailRecord = detail ? data.record?.achievements[detail.id] : undefined
  const firstEarned = achievements.find(achievement => isAchievementEarned(data.record?.achievements[achievement.id])) ?? achievements[0]
  useEffect(() => { onReady?.() }, [onReady, view])
  const navigate = (screen: 'home' | 'achievements' | 'journal' | 'collections' | 'settings') => onNavigate({ screen, gameId: null })
  return <div className={`zp-personal zp-personal--${view}`}>
    <nav className="zp-personal-nav" aria-label="Your collection"><a href="/" onClick={event => { if (shouldHandleLinkClick(event)) { event.preventDefault(); navigate('home') } }}>← Games room</a><span>ZENPLAY <span aria-hidden="true">✦</span> PERSONAL COLLECTION</span><div><a href="/achievements/" aria-current={view === 'achievements' ? 'page' : undefined} onClick={event => { if (shouldHandleLinkClick(event)) { event.preventDefault(); navigate('achievements') } }}>Cabinet</a><a href="/journal/" aria-current={view === 'journal' ? 'page' : undefined} onClick={event => { if (shouldHandleLinkClick(event)) { event.preventDefault(); navigate('journal') } }}>Journal</a><a href="/collections/" onClick={event => { if (shouldHandleLinkClick(event)) { event.preventDefault(); navigate('collections') } }}>Collections</a><a href="/settings/" onClick={event => { if (shouldHandleLinkClick(event)) { event.preventDefault(); navigate('settings') } }}>Display</a></div></nav>
    <header className="zp-personal-heading"><div><h1 data-screen-heading tabIndex={-1}>{view === 'achievements' ? 'Your cabinet' : 'Your journal'}<span aria-hidden="true">.</span></h1><p className="zp-personal-count" role="status" aria-live="polite">{data.status === 'loading' ? 'Opening your collection…' : data.status === 'unavailable' ? 'Your records can’t be opened.' : view === 'achievements' ? `${summary.earned} of ${summary.total} emblems collected` : `${summary.completedGames} recorded finishes · ${summary.completedTables} ${summary.completedTables === 1 ? 'Daily Table' : 'Daily Tables'}`}</p></div><div className="zp-personal-cover"><AchievementEmblem reference={firstEarned.artworkRef!} earned={summary.earned > 0} /></div></header>
    {data.status === 'unavailable' ? <p className="zp-personal-notice" role="status">Your saved records are kept. You can still browse and play.</p> : null}
    {view === 'achievements' ? <><div className="zp-cabinet-tools" role="group" aria-label="Achievement collection filter">{[['all', 'All emblems'], ['earned', 'Collected'], ['discover', 'To discover']].map(([value, label]) => <button type="button" key={value} aria-pressed={filter === value} onClick={() => setFilter(value)}>{label}<span>{data.status === 'available' ? value === 'all' ? summary.total : value === 'earned' ? summary.earned : summary.total - summary.earned : '—'}</span></button>)}</div>
      {categories.map(category => {
        const items = achievements.filter(achievement => achievementCategory(achievement) === category && (filter === 'all' || (filter === 'earned' ? isAchievementEarned(data.record?.achievements[achievement.id]) : !isAchievementEarned(data.record?.achievements[achievement.id]))))
        return items.length ? <section className="zp-cabinet-shelf" key={category} aria-label={category}><div className="zp-personal-section-title"><p className="zp-eyebrow">{category}</p><span>{items.length} {items.length === 1 ? 'emblem' : 'emblems'}</span></div><ul>{items.map(achievement => {
          const value = data.record?.achievements[achievement.id], earned = isAchievementEarned(value)
          return <li key={achievement.id}><button type="button" className="zp-cabinet-emblem" data-achievement={achievement.id} aria-label={`${achievement.title}. ${earned ? 'Collected' : data.status === 'available' ? `${progressOf(data.record, achievement)} of ${achievement.requirement.target} recorded` : 'Progress unavailable'}. View details`} onClick={() => setSelected(achievement.id)}>
            <span className="zp-cabinet-art"><AchievementEmblem reference={achievement.artworkRef!} earned={earned} />{earned ? <span className="zp-collected-seal" aria-hidden="true">✓</span> : null}</span><h2>{emblemName(achievement.id, achievement.title)}</h2><span className="zp-cabinet-caption">{earned ? 'Collected' : data.status === 'available' ? <ProgressMarks value={progressOf(data.record, achievement)} target={achievement.requirement.target} label={`${achievement.title} progress`} /> : 'Progress unavailable'}</span>
          </button></li>
        })}</ul></section> : null
      })}
      {filter === 'earned' && !summary.earned && data.status === 'available' ? <div className="zp-personal-empty"><h2>Your collection is ready for its first story.</h2><p>Choose any game you enjoy. Your emblems will find their way here.</p></div> : filter === 'discover' && summary.earned === summary.total ? <p className="zp-personal-empty">Every emblem, with a story of its own. Your collection is complete.</p> : null}
      <details className="zp-record-help"><summary>About your emblems</summary><p>Emblems use your recorded play. Older totals and unknown dates are explained in your Journal. Collected emblems stay yours when you take a break.</p></details>
    </> : data.status === 'loading' ? <p role="status">Opening your recorded pages…</p> : data.status === 'unavailable' && !data.record ? <p className="zp-personal-empty">Your journal is unavailable while local records cannot be read.</p> : <PlayingJournal record={data.record} statistics={data.statistics} onAchievement={setSelected} />}
    {detail ? <GameDialog id="achievement-detail" title={detail.title} description={detail.description} focusHeading onDismiss={() => setSelected(null)}><div className="zp-achievement-detail"><AchievementEmblem reference={detail.artworkRef!} earned={isAchievementEarned(detailRecord)} /><div>{data.status === 'available' ? <ProgressMarks value={progressOf(data.record, detail)} target={detail.requirement.target} label={`${detail.title} progress`} /> : <p>Progress unavailable.</p>}<p>{detailRecord?.unlockedAt ? `Collected ${journalDate(detailRecord.unlockedAt)}.` : detailRecord?.recognizedAt ? 'Collected · date not recorded.' : data.status === 'available' ? 'To discover' : 'Earned status unavailable.'}</p>{detail.requirement.type === 'improved-games' ? <p className="zp-reward-note">Free play: Fifteen, Pairs or Flags.</p> : null}</div></div><details className="zp-record-help"><summary>About this record</summary><p>{achievementEvidence(detail)}</p>{detailRecord?.recognizedAt ? <p>Original unlock date not recorded. Added from your earlier records on {journalDate(detailRecord.recognizedAt)}.</p> : null}</details><div className="zp-personal-dialog-actions"><button type="button" className="zen-game-button" onClick={() => setSelected(null)}>Return to {view === 'achievements' ? 'cabinet' : 'journal'}</button>{detailGameId ? <a className="zen-game-button" href={gameCatalogue.find(game => game.id === detailGameId)!.target}>Play {gameName(detailGameId)}</a> : detail.requirement.type.startsWith('daily-') ? <a className="zen-game-button" href="/daily/">Visit the Daily Table</a> : null}</div></GameDialog> : null}
  </div>
}
