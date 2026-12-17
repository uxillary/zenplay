import { useRef, useState } from 'react'
import { gameCatalogue, type GameId } from '../app/gameCatalogue'
import { achievements } from '../progression/catalogue'
import { describeBest, journalDate, journalEntries, journalTime, recordedDate } from '../progression/journal'
import { emblemName } from '../progression/presentation'
import type { ProgressionRecord } from '../progression/types'
import type { GameStatistics } from '../persistence/types'
import { AchievementEmblem } from './AchievementEmblem'
import { GameStamp } from './GameStamp'
import { JournalCover } from './JournalCover'
import { findNonogramPuzzle } from '../games/nonograms/model'

const entryCount = (count: number) => `${count} ${count === 1 ? 'entry' : 'entries'}`

const GameRecords = ({ record, statistics, availableGames, onBrowse }: { record: ProgressionRecord | null; statistics: GameStatistics[]; availableGames: readonly GameId[]; onBrowse: (id: GameId) => void }) => {
  const hasPlay = (id: GameId) => Boolean(record?.games[id]?.started || record?.games[id]?.completed || statistics.some(item => item.gameId === id && (item.gamesStarted || item.gamesCompleted)))
  const played = gameCatalogue.filter(game => hasPlay(game.id)), other = gameCatalogue.filter(game => !hasPlay(game.id))
  const item = (game: typeof gameCatalogue[number]) => {
    const tracked = record?.games[game.id], stats = statistics.find(item => item.gameId === game.id)
    return <details key={game.id} data-journal-game={game.id}><summary><GameStamp gameId={game.id} /><span>{game.name}</span><small><strong>{tracked?.completed ?? 0}</strong> finishes</small></summary><div>
      <p>Recorded play: {tracked?.started ?? 0} opened · {tracked?.completed ?? 0} finishes.</p>
      {game.id === 'noughts-crosses' && tracked ? <p>Player wins: {tracked.outcomes.won ?? 0} · Computer wins: {tracked.outcomes.lost ?? 0} · Draws: {tracked.outcomes.draw ?? 0} · Two-player wins: {tracked.outcomes['two-player-win'] ?? 0}.</p> : null}
      {game.id === 'flags' && tracked ? <p>Classic: {tracked.outcomes['classic-completed'] ?? 0} · Reverse: {tracked.outcomes['reverse-completed'] ?? 0} · Practice: {tracked.outcomes['practice-completed'] ?? 0}.</p> : null}
      {stats && (stats.gamesStarted || stats.gamesCompleted) ? <><p>Game totals (undated): {stats.gamesStarted} started · {stats.gamesCompleted} completed.</p>{Object.entries(stats.completionBreakdown).some(([, count]) => count > 0) ? <ul>{Object.entries(stats.completionBreakdown).filter(([, count]) => count > 0).map(([category, count]) => <li key={category}>{game.id === 'nonograms' ? findNonogramPuzzle(category)?.name ?? category : game.id === 'pairs' ? ({ easy: '6 pairs', standard: '8 pairs', more: '12 pairs' } as Record<string, string>)[category] ?? category : category.replaceAll('-', ' ')}: {count}</li>)}</ul> : null}</> : <p>{game.id === 'flags' ? 'Find your Flags results in recent play.' : 'No undated game totals yet.'}</p>}
      <div className="jp-record-actions">{availableGames.includes(game.id) ? <button type="button" onClick={() => onBrowse(game.id)}>View entries <span aria-hidden="true">↗</span></button> : null}<a href={game.target}>Play {game.name} <span aria-hidden="true">↗</span></a></div>
    </div></details>
  }
  return <section className="zp-journal-records" aria-labelledby="journal-records-title"><h2 id="journal-records-title">At each table</h2>
  {played.length ? played.map(item) : <p className="jp-unplayed-note">Your game records will appear here.</p>}
  {other.length ? <details className="jp-other-tables"><summary>Other games <span>{other.length}</span></summary><div>{other.map(item)}</div></details> : null}
  <details className="zp-record-help"><summary>About these totals</summary><p>Recorded play begins when tracking started. Game totals may include earlier free play, without dates. The totals overlap and aren’t added together.</p></details>
</section>
}

export const PlayingJournal = ({ record, statistics, onAchievement }: { record: ProgressionRecord | null; statistics: GameStatistics[]; onAchievement: (id: string) => void }) => {
  const [filter, setFilter] = useState('accomplishments'), [date, setDate] = useState(''), [visible, setVisible] = useState(24)
  const [gameFilter, setGameFilter] = useState<GameId | 'all'>('all')
  const bookmarks = useRef<HTMLDivElement>(null)
  const entries = journalEntries(record)
  const availableGames = gameCatalogue.filter(game => entries.some(entry => entry.gameId === game.id))
  const browseGame = (id: GameId | 'all') => {
    setGameFilter(id); setFilter('all'); setDate(''); setVisible(24)
    if (id === 'all') bookmarks.current?.scrollTo({ left: 0 })
    else bookmarks.current?.querySelector<HTMLButtonElement>(`[data-journal-browse="${id}"]`)?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
  }
  const resetView = () => {
    setGameFilter('all'); setFilter('accomplishments'); setDate(''); setVisible(24)
    bookmarks.current?.scrollTo({ left: 0 })
    document.getElementById('journal-pages-heading')?.focus({ preventScroll: true })
  }
  const dateEntries = gameFilter === 'all' ? entries : entries.filter(entry => entry.gameId === gameFilter)
  const dates = [...new Set(dateEntries.map(entry => recordedDate(entry.occurredAt)))].sort().reverse()
  const filtered = entries.filter(entry => (gameFilter === 'all' || entry.gameId === gameFilter) && (!date || recordedDate(entry.occurredAt) === date) && (filter === 'all' || filter === 'accomplishments' && entry.kind !== 'visit' || filter === 'games' && ['game', 'daily'].includes(entry.kind) || filter === 'daily' && ['daily', 'table'].includes(entry.kind) || filter === entry.kind))
  const groups = new Map<string, typeof filtered>()
  for (const entry of filtered.slice(0, visible)) { const day = recordedDate(entry.occurredAt); groups.set(day, [...(groups.get(day) ?? []), entry]) }
  const bests = Object.entries(record?.bests ?? {}).flatMap(([key, best]) => { const label = describeBest(key, best.value); return label ? [{ key, ...best, ...label }] : [] })
  const recognized = achievements.filter(achievement => record?.achievements[achievement.id]?.recognizedAt && !record.achievements[achievement.id].unlockedAt)
  return <div className="zp-journal-spread">
    <section className="zp-journal-pages" aria-label="Your recorded activity">
      <div className="jp-page-heading"><h2 id="journal-pages-heading" tabIndex={-1}>Pages of play</h2><span>Recorded dates · UTC</span></div>
      {availableGames.length ? <div ref={bookmarks} className="jp-game-bookmarks" role="group" aria-label="Browse journal by game"><button type="button" data-journal-browse="all" aria-pressed={gameFilter === 'all'} onClick={() => browseGame('all')}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><path d="M3 4h6c2 0 3 1 3 3v14c0-2-1-3-3-3H3Zm18 0h-6c-2 0-3 1-3 3v14c0-2 1-3 3-3h6Z" /></svg><span><strong>All games</strong><small>{entryCount(entries.length)}</small></span></button>{availableGames.map(game => <button key={game.id} type="button" data-journal-browse={game.id} aria-pressed={gameFilter === game.id} onClick={() => browseGame(game.id)}><GameStamp gameId={game.id} /><span><strong>{game.shortName ?? game.name}</strong><small>{entryCount(entries.filter(entry => entry.gameId === game.id).length)}</small></span></button>)}</div> : null}
      {entries.length ? <div className="jp-browse-tools">{dates.length ? <nav className="zp-journal-calendar" aria-label="Recent recorded dates">{dates.slice(0, 7).reverse().map(day => {
        const count = dateEntries.filter(entry => recordedDate(entry.occurredAt) === day).length
        return <button type="button" key={day} aria-pressed={day === date} aria-label={`${journalDate(`${day}T12:00:00Z`)}, ${count} recorded ${count === 1 ? 'entry' : 'entries'}`} onClick={() => { setDate(value => value === day ? '' : day); setVisible(24) }}><small>{new Intl.DateTimeFormat('en-GB', { timeZone: 'UTC', month: 'short' }).format(new Date(`${day}T12:00:00Z`))}</small><strong>{Number(day.slice(-2))}</strong><span className="jp-date-marks" aria-hidden="true">{Array.from({ length: Math.min(3, count) }, (_, i) => <i key={i} />)}</span></button>
      })}</nav> : null}
      {entries.length ? <div className="zp-journal-controls"><label>Show<select value={filter} onChange={event => { setFilter(event.target.value); setVisible(24) }}><option value="accomplishments">Accomplishments</option><option value="all">All activity</option><option value="games">Games &amp; rounds</option><option value="daily">Daily Table</option><option value="best">Personal bests</option><option value="achievement">Emblems</option></select></label>{dates.length > 1 ? <label>Date<select value={date} onChange={event => { setDate(event.target.value); setVisible(24) }}><option value="">All recorded dates</option>{dates.map(day => <option key={day} value={day}>{journalDate(`${day}T12:00:00Z`)}</option>)}</select></label> : null}</div> : null}</div> : null}
      {entries.length ? <div className="jp-view-status"><span role="status" aria-live="polite">{filtered.length > visible ? `${visible} of ${filtered.length} entries` : `${filtered.length} recorded ${filtered.length === 1 ? 'entry' : 'entries'}`}{gameFilter !== 'all' ? ` · ${gameCatalogue.find(game => game.id === gameFilter)!.name}` : ''}</span>{date || gameFilter !== 'all' || filter !== 'accomplishments' ? <button type="button" className="jp-reset-view" onClick={resetView}>Reset view <span aria-hidden="true">↺</span></button> : null}</div> : null}
      {filtered.length ? [...groups].map(([day, dayEntries]) => <section className="zp-journal-day" key={day} aria-label={journalDate(`${day}T12:00:00Z`)}><h3><time dateTime={day}>{journalDate(`${day}T12:00:00Z`)}</time></h3><ol>{dayEntries.map(entry => <li key={entry.id} data-journal-kind={entry.kind} data-journal-entry-game={entry.gameId}>
        <div className="jp-entry-art" aria-hidden="true">{entry.achievementId || entry.kind === 'table' ? <AchievementEmblem reference={`achievement/${entry.achievementId ?? 'daily-table-first'}`} earned /> : entry.gameId ? <GameStamp gameId={entry.gameId} /> : null}</div>
        <div><div className="zp-journal-entry-meta"><span>{entry.kind === 'achievement' ? 'Emblem' : entry.kind === 'table' ? 'Daily Table complete' : entry.kind === 'best' ? '✦ Personal best' : entry.kind === 'visit' ? 'Opened' : entry.kind === 'daily' ? 'Daily challenge' : entry.journeyWeek ? 'Weekly journey' : 'Finished'}</span><time dateTime={entry.occurredAt}>{journalTime(entry.occurredAt)}</time></div><h4>{entry.achievementId ? <button type="button" onClick={() => onAchievement(entry.achievementId!)}>{entry.title} <span aria-hidden="true">↗</span></button> : entry.title}</h4>{entry.kind !== 'achievement' ? <p>{entry.detail}</p> : null}</div>
      </li>)}</ol></section>) : <div className="zp-personal-empty jp-empty"><JournalCover /><h3>{entries.length ? 'A quiet page.' : 'Your next chapter.'}</h3><p>{entries.length ? 'Try another date or view.' : 'Play a game to begin your journal.'}</p>{entries.length ? <button type="button" className="jp-clear-filters" onClick={() => { browseGame('all') }}>See all activity <span aria-hidden="true">↗</span></button> : <div className="jp-first-games">{(['solitaire', 'sudoku', 'pairs'] as const).map(id => { const game = gameCatalogue.find(game => game.id === id)!; return <a key={id} href={game.target}><GameStamp gameId={id} /><span>{game.name}</span><span aria-hidden="true">↗</span></a> })}</div>}</div>}
      {filtered.length > visible ? <button type="button" className="zp-personal-more" onClick={() => setVisible(value => value + 24)}>Earlier entries ↓</button> : null}
      {recognized.length ? <details className="zp-journal-recognized"><summary>{recognized.length} undated emblems</summary><p>The original unlock dates weren’t recorded. These emblems stay outside your dated pages.</p><div>{recognized.map(achievement => <button type="button" key={achievement.id} onClick={() => onAchievement(achievement.id)}><AchievementEmblem reference={achievement.artworkRef!} earned /><span>{emblemName(achievement.id, achievement.title)}</span></button>)}</div></details> : null}
      <details className="zp-record-help"><summary>About your journal</summary><p>Up to 100 recent game events, plus kept emblems, bests and Daily Table records. Dates use UTC. Missing entries don’t mean you didn’t play. Older undated game totals are shown separately.</p></details>
    </section>
    <aside className="zp-journal-margin"><section className="zp-journal-bests" aria-labelledby="journal-bests-title"><h2 id="journal-bests-title">Personal bests</h2>{bests.length ? <ul>{bests.map(best => <li key={best.key}><GameStamp gameId={best.gameId} /><div><strong>{best.result}</strong><span>{best.label}</span><small>{journalDate(best.achievedAt, true)}</small></div></li>)}</ul> : <><nav className="jp-bests-empty jp-bests-links" aria-label="Games with personal bests">{(['fifteen', 'pairs', 'flags'] as const).map(id => { const game = gameCatalogue.find(game => game.id === id)!; return <a key={id} href={game.target}><GameStamp gameId={id} /><span>{game.shortName ?? game.name}</span></a> })}</nav><p>Your first results go here.</p></>}<details className="zp-record-help"><summary>How bests compare</summary><p>Fifteen uses moves, Pairs uses turns per board size, and Flags uses scores per mode and region. A first result sets a best; a better later result is an improvement.</p></details></section><GameRecords record={record} statistics={statistics} availableGames={availableGames.map(game => game.id)} onBrowse={id => { browseGame(id); document.getElementById('journal-pages-heading')?.focus() }} /></aside>
  </div>
}
