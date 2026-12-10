import { useEffect, useState } from 'react'
import { gameCatalogue } from '../app/gameCatalogue'
import { shouldHandleLinkClick, type AppNavigation } from '../app/navigation'
import { achievementCategory, achievementEvidence, achievementProgress, achievements, isAchievementEarned, type Achievement, type AchievementCategory } from '../progression/catalogue'
import { collectionSummary, describeBest, gameName, journalDate, journalEntries, journalTime, recordedDate } from '../progression/journal'
import { usePersonalProgress } from '../progression/usePersonalProgress'
import type { ProgressionRecord } from '../progression/types'
import type { GameStatistics } from '../persistence/types'
import { AchievementEmblem } from './AchievementEmblem'
import { GameDialog } from './GameDialog'

type Props = { view: 'achievements' | 'journal'; onNavigate: (navigation: AppNavigation) => void; onReady?: () => void }
const categories: AchievementCategory[] = ['First pleasures', 'At the games table', 'A little exploration', 'Your own progress', 'The Daily Table']
const achievementForGame: Record<string, string> = { solitaire: 'solitaire-first', sudoku: 'sudoku-solved', mahjong: 'mahjong-first', pairs: 'pairs-first', fifteen: 'fifteen-first', 'word-search': 'word-search-first', 'noughts-crosses': 'noughts-round', flags: 'flags-classic' }
const progressOf = (record: ProgressionRecord | null, achievement: Achievement) => Math.min(achievement.requirement.target, Math.max(record?.achievements[achievement.id]?.progress ?? 0, record ? achievementProgress(record, achievement.requirement) : 0))

const GameRecords = ({ record, statistics }: { record: ProgressionRecord | null; statistics: GameStatistics[] }) => <section className="zp-journal-records" aria-labelledby="journal-records-title">
  <p className="zp-eyebrow">Figures with a little context</p><h2 id="journal-records-title">At each games table</h2>
  <p className="zp-journal-note">Progression covers recorded play since tracking began. The separate game statistics may include earlier free play; their dates are not recorded. These totals overlap and are not added together.</p>
  {gameCatalogue.map(game => {
    const tracked = record?.games[game.id], stats = statistics.find(item => item.gameId === game.id)
    const hasStatistics = Boolean(stats && (stats.gamesStarted || stats.gamesCompleted))
    return <details key={game.id}><summary><span>{game.name}</span><small>{tracked?.completed ?? 0} tracked finishes</small></summary><div>
      <p>Progression: {tracked?.started ?? 0} sessions opened · {tracked?.completed ?? 0} game or puzzle accomplishments.</p>
      {game.id === 'noughts-crosses' && tracked ? <p>Computer rounds: {tracked.outcomes.won ?? 0} player wins, {tracked.outcomes.lost ?? 0} computer wins. Draws: {tracked.outcomes.draw ?? 0}. Two-player wins: {tracked.outcomes['two-player-win'] ?? 0}.</p> : null}
      {game.id === 'flags' && tracked ? <p>Classic: {tracked.outcomes['classic-completed'] ?? 0} · Reverse: {tracked.outcomes['reverse-completed'] ?? 0} · Practice: {tracked.outcomes['practice-completed'] ?? 0} finished sessions.</p> : null}
      {hasStatistics ? <><p>Game statistics: {stats!.gamesStarted} started · {stats!.gamesCompleted} completed.</p>{Object.entries(stats!.completionBreakdown).some(([, count]) => count > 0) ? <ul>{Object.entries(stats!.completionBreakdown).filter(([, count]) => count > 0).map(([category, count]) => <li key={category}>{game.id === 'pairs' ? ({ easy: '6 pairs', standard: '8 pairs', more: '12 pairs' } as Record<string, string>)[category] ?? category : category.replaceAll('-', ' ')}: {count}</li>)}</ul> : null}</> : <p>{game.id === 'flags' ? 'Flags has no older game-statistics store. New supported results are recorded through progression.' : 'No earlier game statistics are stored here.'}</p>}
    </div></details>
  })}
</section>

const Journal = ({ record, statistics, onAchievement }: { record: ProgressionRecord | null; statistics: GameStatistics[]; onAchievement: (id: string) => void }) => {
  const [filter, setFilter] = useState('accomplishments')
  const [date, setDate] = useState('')
  const [visible, setVisible] = useState(24)
  const entries = journalEntries(record)
  const dates = [...new Set(entries.map(entry => recordedDate(entry.occurredAt)))].sort().reverse()
  const filtered = entries.filter(entry => (!date || recordedDate(entry.occurredAt) === date) && (filter === 'all' || filter === 'accomplishments' && entry.kind !== 'visit' || filter === 'games' && ['game', 'daily'].includes(entry.kind) || filter === 'daily' && ['daily', 'table'].includes(entry.kind) || filter === entry.kind))
  const groups = new Map<string, typeof filtered>()
  for (const entry of filtered.slice(0, visible)) { const day = recordedDate(entry.occurredAt); groups.set(day, [...(groups.get(day) ?? []), entry]) }
  const bests = Object.entries(record?.bests ?? {}).flatMap(([key, best]) => { const label = describeBest(key, best.value); return label ? [{ key, ...best, ...label }] : [] })
  const recognized = achievements.filter(achievement => record?.achievements[achievement.id]?.recognizedAt && !record.achievements[achievement.id].unlockedAt)
  return <div className="zp-journal-spread">
    <section className="zp-journal-pages" aria-labelledby="journal-pages-title"><div className="zp-personal-section-title"><p className="zp-eyebrow">From your own games room</p><h2 id="journal-pages-title">Small moments, kept.</h2></div>
      <div className="zp-journal-controls"><label>Show<select value={filter} onChange={event => { setFilter(event.target.value); setVisible(24) }}><option value="accomplishments">Accomplishments</option><option value="all">All recorded activity</option><option value="games">Games &amp; rounds</option><option value="daily">Daily Table</option><option value="best">Personal bests</option><option value="achievement">Achievement unlocks</option></select></label><label>Recorded date<select value={date} onChange={event => { setDate(event.target.value); setVisible(24) }}><option value="">All recorded dates</option>{dates.map(day => <option key={day} value={day}>{journalDate(`${day}T12:00:00Z`)}</option>)}</select></label></div>
      <p className="zp-journal-note">Up to 100 recent gameplay events, plus retained achievement, best and Daily Table records. Recorded dates use UTC. A missing entry does not mean you didn’t play.</p>
      {filtered.length ? [...groups].map(([day, dayEntries]) => <section className="zp-journal-day" key={day} aria-label={journalDate(`${day}T12:00:00Z`)}><h3><time dateTime={day}>{journalDate(`${day}T12:00:00Z`)}</time></h3><ol>{dayEntries.map(entry => <li key={entry.id} data-journal-kind={entry.kind}>
        <AchievementEmblem reference={`achievement/${entry.achievementId ?? (entry.kind === 'table' ? 'daily-table-first' : entry.kind === 'best' ? 'personal-best-first' : entry.kind === 'daily' ? 'daily-first' : entry.gameId ? achievementForGame[entry.gameId] : 'first-finish')}`} earned={entry.kind !== 'visit'} />
        <div><p className="zp-journal-entry-kind">{entry.kind === 'achievement' ? 'Achievement unlocked' : entry.kind === 'table' ? 'Daily Table complete' : entry.kind === 'best' ? 'Personal record' : entry.kind === 'visit' ? 'A game opened' : entry.kind === 'daily' ? 'Daily challenge' : 'A game finished'}</p><h4>{entry.title}</h4><p>{entry.detail}</p><time dateTime={entry.occurredAt}>{journalTime(entry.occurredAt)}</time>{entry.achievementId ? <button type="button" onClick={() => onAchievement(entry.achievementId!)}>See the emblem <span aria-hidden="true">↗</span></button> : null}</div>
      </li>)}</ol></section>) : <div className="zp-personal-empty"><span aria-hidden="true">✦</span><h3>{entries.length ? 'A quiet page.' : 'A fresh page, waiting for a game.'}</h3><p>{entries.length ? 'There are no retained entries for this selection. Try another date or view.' : 'Your new games and accomplishments will find a place here. Earlier game statistics, when available, remain below.'}</p></div>}
      {filtered.length > visible ? <button type="button" className="zp-personal-more" onClick={() => setVisible(value => value + 24)}>Read earlier entries <span aria-hidden="true">↓</span></button> : null}
      {recognized.length ? <aside className="zp-journal-recognized"><h3>Collected, with no original date</h3><p>These accomplishments are supported by your records. Their original unlock dates weren’t recorded, so they are kept out of the dated pages.</p><div>{recognized.map(achievement => <button type="button" key={achievement.id} onClick={() => onAchievement(achievement.id)}>{achievement.title}</button>)}</div></aside> : null}
    </section>
    <aside className="zp-journal-margin"><section className="zp-journal-bests" aria-labelledby="journal-bests-title"><p className="zp-eyebrow">Your own measure</p><h2 id="journal-bests-title">Personal bests</h2>{bests.length ? <ul>{bests.map(best => <li key={best.key}><strong>{best.result}</strong><span>{best.label}</span><small>Recorded {journalDate(best.achievedAt, true)}</small></li>)}</ul> : <p>Your first comparable free-play results will be kept here. Each mode keeps its own measure.</p>}<p className="zp-journal-note">Fifteen moves, Pairs turns by board size, and Flags scores by mode and region. A first result sets a best; a better later result is an improvement.</p></section><GameRecords record={record} statistics={statistics} /></aside>
  </div>
}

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
    <header className="zp-personal-heading"><div><p className="zp-eyebrow">{view === 'achievements' ? 'A collection of small pleasures' : 'A few pages, all your own'}</p><h1 data-screen-heading tabIndex={-1}>{view === 'achievements' ? 'The Achievement Cabinet' : 'Your Playing Journal'}<span aria-hidden="true">.</span></h1><p>{view === 'achievements' ? 'Every emblem has a story. Take your time with yours.' : 'Good games. Familiar places. Moments worth keeping.'}</p><p className="zp-personal-count" role="status" aria-live="polite">{data.status === 'loading' ? 'Opening your collection…' : data.status === 'unavailable' ? 'Your local collection could not be read or updated.' : view === 'achievements' ? `${summary.earned} of ${summary.total} emblems collected` : `${summary.completedGames} recorded finishes · ${summary.completedTables} completed Daily Tables`}</p></div><div className="zp-personal-cover"><AchievementEmblem reference={firstEarned.artworkRef!} earned={summary.earned > 0} /><span>{summary.earned ? 'FROM YOUR COLLECTION' : 'YOUR FIRST CHAPTER'}</span></div></header>
    {data.status === 'unavailable' ? <p className="zp-personal-notice" role="status">Local storage is unavailable or uses an unsupported version. Existing data is kept. You can still browse the catalogue and play.</p> : null}
    {view === 'achievements' ? <><div className="zp-cabinet-tools" role="group" aria-label="Achievement collection filter">{[['all', 'All emblems'], ['earned', 'Collected'], ['discover', 'To discover']].map(([value, label]) => <button type="button" key={value} aria-pressed={filter === value} onClick={() => setFilter(value)}>{label}<span>{data.status === 'available' ? value === 'all' ? summary.total : value === 'earned' ? summary.earned : summary.total - summary.earned : '—'}</span></button>)}</div>
      {categories.map(category => {
        const items = achievements.filter(achievement => achievementCategory(achievement) === category && (filter === 'all' || (filter === 'earned' ? isAchievementEarned(data.record?.achievements[achievement.id]) : !isAchievementEarned(data.record?.achievements[achievement.id]))))
        return items.length ? <section className="zp-cabinet-shelf" key={category} aria-label={category}><div className="zp-personal-section-title"><p className="zp-eyebrow">{category}</p><span>{items.length} {items.length === 1 ? 'emblem' : 'emblems'}</span></div><ul>{items.map(achievement => {
          const value = data.record?.achievements[achievement.id], earned = isAchievementEarned(value)
          return <li key={achievement.id}><button type="button" className="zp-cabinet-emblem" data-achievement={achievement.id} aria-label={`${achievement.title}. ${earned ? 'Collected' : data.status === 'available' ? 'To discover' : 'Progress unavailable'}. View details`} onClick={() => setSelected(achievement.id)}>
            <AchievementEmblem reference={achievement.artworkRef!} earned={earned} /><h2>{achievement.title}</h2><p>{achievement.description}</p><span className="zp-cabinet-caption">{earned ? value?.unlockedAt ? journalDate(value.unlockedAt, true) : 'Collected · date not recorded' : data.status === 'available' ? `${progressOf(data.record, achievement)} of ${achievement.requirement.target} recorded` : 'Progress unavailable'}</span>
          </button></li>
        })}</ul></section> : null
      })}
      {filter === 'earned' && !summary.earned && data.status === 'available' ? <div className="zp-personal-empty"><h2>Your collection is ready for its first story.</h2><p>Choose any game you enjoy. Your emblems will find their way here.</p></div> : filter === 'discover' && summary.earned === summary.total ? <p className="zp-personal-empty">Every emblem, with a story of its own. Your collection is complete.</p> : null}
      <p className="zp-personal-footnote">Progress uses recorded accomplishments. Older game totals and undated recognition are explained in your journal. Emblems stay collected when you take a break.</p>
    </> : data.status === 'loading' ? <p role="status">Opening your recorded pages…</p> : data.status === 'unavailable' && !data.record ? <p className="zp-personal-empty">Your journal is unavailable while local records cannot be read.</p> : <Journal record={data.record} statistics={data.statistics} onAchievement={setSelected} />}
    {detail ? <GameDialog id="achievement-detail" title={detail.title} description={detail.description} focusHeading onDismiss={() => setSelected(null)}><div className="zp-achievement-detail"><AchievementEmblem reference={detail.artworkRef!} earned={isAchievementEarned(detailRecord)} /><div><p className="zp-eyebrow">{achievementCategory(detail)}</p><p>{data.status === 'available' ? `${progressOf(data.record, detail)} of ${detail.requirement.target} recorded` : 'Local progress is unavailable.'}</p><p>{detailRecord?.unlockedAt ? `Unlocked ${journalDate(detailRecord.unlockedAt)}.` : detailRecord?.recognizedAt ? `Collected. Original unlock date not recorded; recognised on this device ${journalDate(detailRecord.recognizedAt)}.` : data.status === 'available' ? 'Yet to discover, at your own pace.' : 'Earned status is unavailable while local records cannot be read.'}</p></div></div><p className="zp-journal-note">{achievementEvidence(detail)}</p><div className="zp-personal-dialog-actions"><button type="button" className="zen-game-button" onClick={() => setSelected(null)}>Return to {view === 'achievements' ? 'cabinet' : 'journal'}</button>{detailGameId ? <a className="zen-game-button" href={gameCatalogue.find(game => game.id === detailGameId)!.target}>Play {gameName(detailGameId)}</a> : detail.requirement.type.startsWith('daily-') ? <a className="zen-game-button" href="/daily/">Visit the Daily Table</a> : null}</div></GameDialog> : null}
  </div>
}
