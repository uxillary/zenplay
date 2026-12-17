import { useEffect, useState } from 'react'
import { CollectionNavigation } from './CollectionNavigation'
import { gameCatalogue } from '../app/gameCatalogue'
import { type AppNavigation } from '../app/navigation'
import { achievementCategory, achievementEvidence, achievementProgress, achievements, isAchievementEarned, type Achievement, type AchievementCategory } from '../progression/catalogue'
import { collectionSummary, gameName, journalDate } from '../progression/journal'
import { usePersonalProgress } from '../progression/usePersonalProgress'
import type { ProgressionRecord } from '../progression/types'
import { PlayingJournal } from './PlayingJournal'
import { AchievementEmblem } from './AchievementEmblem'
import { GameDialog } from './GameDialog'
import { ProgressMarks } from './ProgressMarks'
import { emblemName } from '../progression/presentation'
import './cabinet-polish.css'
import { JournalCover } from './JournalCover'
import './journal-polish.css'

type Props = { view: 'achievements' | 'journal'; onNavigate: (navigation: AppNavigation) => void; onReady?: () => void }
const categories: AchievementCategory[] = ['First pleasures', 'At the games table', 'A little exploration', 'Your own progress', 'The Daily Table']
const progressOf = (record: ProgressionRecord | null, achievement: Achievement) => Math.min(achievement.requirement.target, Math.max(record?.achievements[achievement.id]?.progress ?? 0, record ? achievementProgress(record, achievement.requirement) : 0))
const CabinetSeal = ({ collected }: { collected: boolean }) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{collected ? <><circle cx="12" cy="12" r="9" /><path d="m8 12 3 3 5-6" /></> : <><rect x="6" y="10" width="12" height="10" rx="2" /><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 4v2" /></>}</svg>

export const PersonalCollection = ({ view, onNavigate, onReady }: Props) => {
  const data = usePersonalProgress()
  const [filter, setFilter] = useState('all')
  const [selected, setSelected] = useState<string | null>(null)
  const summary = collectionSummary(data.record)
  const detail = achievements.find(achievement => achievement.id === selected)
  const detailGameId = detail && 'gameId' in detail.requirement ? detail.requirement.gameId : undefined
  const detailRecord = detail ? data.record?.achievements[detail.id] : undefined
  const firstEarned = achievements.find(achievement => isAchievementEarned(data.record?.achievements[achievement.id])) ?? achievements[0]
  const collected = achievements.filter(achievement => isAchievementEarned(data.record?.achievements[achievement.id]))
  const cover = [...collected, ...achievements].filter((achievement, index, items) => items.findIndex(item => item.id === achievement.id) === index).slice(0, 3)
  useEffect(() => { onReady?.() }, [onReady, view])
  return <div className={`zp-personal zp-personal--${view}${view === 'achievements' ? ' cb-cabinet' : ' jp-journal'}`}>
    <CollectionNavigation current={view} onNavigate={onNavigate} />
    <header className="zp-personal-heading"><div><p className="zp-eyebrow">{view === 'achievements' ? 'Small moments, worth keeping' : 'A few good moments'}</p><h1 data-screen-heading tabIndex={-1}>{view === 'achievements' ? 'Your cabinet' : 'Your journal'}<span aria-hidden="true">.</span></h1><p className="zp-personal-count" role="status" aria-live="polite">{data.status === 'loading' ? 'Opening your collection…' : data.status === 'unavailable' ? 'Your records can’t be opened.' : view === 'achievements' ? `${summary.earned} of ${summary.total} emblems collected` : `${summary.completedGames} recorded finishes · ${summary.completedTables} ${summary.completedTables === 1 ? 'Daily Table' : 'Daily Tables'}`}</p></div>{view === 'achievements' ? <div className="cb-cover" aria-hidden="true">{cover.map(achievement => <AchievementEmblem key={achievement.id} reference={achievement.artworkRef!} earned={data.status === 'available' && isAchievementEarned(data.record?.achievements[achievement.id])} />)}</div> : <JournalCover />}</header>
    {data.status === 'unavailable' ? <p className="zp-personal-notice" role="status">Your saved records are kept. You can still browse and play.</p> : null}
    {view === 'achievements' ? <>
      {data.status === 'available' && collected.length > 0 && filter === 'all' ? <section className="cb-kept" aria-labelledby="cb-kept-heading"><div><h2 id="cb-kept-heading">Yours to keep</h2>{collected.length > 3 ? <button type="button" onClick={() => setFilter('earned')}>View all {collected.length} <span aria-hidden="true">↗</span></button> : <span>{collected.length} collected</span>}</div><ul>{collected.slice(0, 3).map(achievement => <li key={achievement.id}><button type="button" data-cabinet-find={achievement.id} onClick={() => setSelected(achievement.id)}><AchievementEmblem reference={achievement.artworkRef!} earned /><span><strong>{emblemName(achievement.id, achievement.title)}</strong><small><CabinetSeal collected />Collected</small></span><span className="cb-find-arrow" aria-hidden="true">↗</span></button></li>)}</ul></section> : null}
      <div className="zp-cabinet-tools" role="group" aria-label="Achievement collection filter">{[['all', 'All emblems'], ['earned', 'Collected'], ['discover', 'To discover']].map(([value, label]) => <button type="button" key={value} aria-pressed={filter === value} onClick={() => setFilter(value)}>{label}<span>{data.status === 'available' ? value === 'all' ? summary.total : value === 'earned' ? summary.earned : summary.total - summary.earned : '—'}</span></button>)}</div>
      {categories.map(category => {
        const items = achievements.filter(achievement => achievementCategory(achievement) === category && (filter === 'all' || (filter === 'earned' ? isAchievementEarned(data.record?.achievements[achievement.id]) : !isAchievementEarned(data.record?.achievements[achievement.id]))))
        const all = achievements.filter(achievement => achievementCategory(achievement) === category)
        const earnedCount = all.filter(achievement => isAchievementEarned(data.record?.achievements[achievement.id])).length
        return items.length ? <section className="zp-cabinet-shelf" key={category} aria-label={category}><div className="zp-personal-section-title"><div><span className="cb-shelf-number" aria-hidden="true">0{categories.indexOf(category) + 1}</span><h2>{category}</h2></div><div className="cb-shelf-tally"><span>{data.status === 'available' ? `${earnedCount} / ${all.length} collected` : 'Progress unavailable'}</span><span className="cb-shelf-marks" aria-hidden="true">{all.map((achievement, i) => <i key={achievement.id} className={data.status === 'available' && i < earnedCount ? 'is-collected' : ''} />)}</span></div></div><ul>{items.map(achievement => {
          const value = data.record?.achievements[achievement.id], earned = isAchievementEarned(value)
          return <li key={achievement.id} data-cabinet-state={data.status !== 'available' ? 'unavailable' : earned ? 'collected' : 'discover'}><button type="button" className="zp-cabinet-emblem" data-achievement={achievement.id} aria-label={`${achievement.title}. ${earned ? 'Collected' : data.status === 'available' ? `${progressOf(data.record, achievement)} of ${achievement.requirement.target} recorded` : 'Progress unavailable'}. View details`} onClick={() => setSelected(achievement.id)}>
            <span className="cb-object-number" aria-hidden="true">{String(achievements.indexOf(achievement) + 1).padStart(2, '0')}</span><span className="zp-cabinet-art"><AchievementEmblem reference={achievement.artworkRef!} earned={earned} /></span><h3>{emblemName(achievement.id, achievement.title)}</h3><span className="zp-cabinet-caption">{data.status !== 'available' ? 'Progress unavailable' : earned ? <span className="cb-state-label"><CabinetSeal collected />Collected</span> : <><span className="cb-state-label"><CabinetSeal collected={false} />To discover</span><ProgressMarks value={progressOf(data.record, achievement)} target={achievement.requirement.target} label={`${achievement.title} progress`} /></>}</span>
          </button></li>
        })}</ul></section> : null
      })}
      {data.status === 'available' && (filter === 'earned' && !summary.earned || filter === 'discover' && summary.earned === summary.total) ? <div className="zp-personal-empty cb-empty"><AchievementEmblem reference={firstEarned.artworkRef!} earned={summary.earned > 0} /><div><h2>{summary.earned ? 'Every emblem has a home.' : 'A place for your first story.'}</h2><p>{summary.earned ? 'Your cabinet is yours to enjoy.' : 'Play something you enjoy. Your first emblem will find its way here.'}</p><button type="button" onClick={() => setFilter('all')}>Explore emblems <span aria-hidden="true">↗</span></button></div></div> : null}
      <details className="zp-record-help"><summary>About your emblems</summary><p>Emblems use your recorded play. Older totals and unknown dates are explained in your Journal. Collected emblems stay yours when you take a break.</p></details>
    </> : data.status === 'loading' ? <p role="status">Opening your recorded pages…</p> : data.status === 'unavailable' && !data.record ? <p className="zp-personal-empty">Your journal is unavailable while local records cannot be read.</p> : <PlayingJournal record={data.record} statistics={data.statistics} onAchievement={setSelected} />}
    {detail ? <GameDialog id="achievement-detail" title={detail.title} description={detail.description} focusHeading onDismiss={() => setSelected(null)}><div className={`zp-achievement-detail${view === 'achievements' ? ' cb-achievement-detail' : ''}`}><AchievementEmblem reference={detail.artworkRef!} earned={isAchievementEarned(detailRecord)} /><div>{data.status === 'available' ? <ProgressMarks value={progressOf(data.record, detail)} target={detail.requirement.target} label={`${detail.title} progress`} /> : <p>Progress unavailable.</p>}<p>{detailRecord?.unlockedAt ? `Collected ${journalDate(detailRecord.unlockedAt)}.` : detailRecord?.recognizedAt ? 'Collected · date not recorded.' : data.status === 'available' ? 'To discover' : 'Earned status unavailable.'}</p>{detail.requirement.type === 'improved-games' ? <p className="zp-reward-note">Free play: Fifteen, Pairs or Flags.</p> : null}</div></div><details className="zp-record-help"><summary>About this record</summary><p>{achievementEvidence(detail)}</p>{detailRecord?.recognizedAt ? <p>Original unlock date not recorded. Added from your earlier records on {journalDate(detailRecord.recognizedAt)}.</p> : null}</details><div className="zp-personal-dialog-actions"><button type="button" className="zen-game-button" onClick={() => setSelected(null)}>Return to {view === 'achievements' ? 'cabinet' : 'journal'}</button>{detailGameId ? <a className="zen-game-button" href={gameCatalogue.find(game => game.id === detailGameId)!.target}>Play {gameName(detailGameId)}</a> : detail.requirement.type.startsWith('daily-') ? <a className="zen-game-button" href="/daily/">Visit the Daily Table</a> : null}</div></GameDialog> : null}
  </div>
}
