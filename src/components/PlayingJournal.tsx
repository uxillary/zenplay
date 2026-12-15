import { useState } from 'react'
import { gameCatalogue } from '../app/gameCatalogue'
import { achievements } from '../progression/catalogue'
import { describeBest, journalDate, journalEntries, journalTime, recordedDate } from '../progression/journal'
import { emblemName } from '../progression/presentation'
import type { ProgressionRecord } from '../progression/types'
import type { GameStatistics } from '../persistence/types'
import { AchievementEmblem } from './AchievementEmblem'
import { GameStamp } from './GameStamp'

const GameRecords = ({ record, statistics }: { record: ProgressionRecord | null; statistics: GameStatistics[] }) => <section className="zp-journal-records" aria-labelledby="journal-records-title">
  <h2 id="journal-records-title">At each table</h2>
  {gameCatalogue.map(game => {
    const tracked = record?.games[game.id], stats = statistics.find(item => item.gameId === game.id)
    return <details key={game.id}><summary><GameStamp gameId={game.id} /><span>{game.name}</span><small>{tracked?.completed ?? 0} finishes</small></summary><div>
      <p>Recorded play: {tracked?.started ?? 0} opened · {tracked?.completed ?? 0} finishes.</p>
      {game.id === 'noughts-crosses' && tracked ? <p>Player wins: {tracked.outcomes.won ?? 0} · Computer wins: {tracked.outcomes.lost ?? 0} · Draws: {tracked.outcomes.draw ?? 0} · Two-player wins: {tracked.outcomes['two-player-win'] ?? 0}.</p> : null}
      {game.id === 'flags' && tracked ? <p>Classic: {tracked.outcomes['classic-completed'] ?? 0} · Reverse: {tracked.outcomes['reverse-completed'] ?? 0} · Practice: {tracked.outcomes['practice-completed'] ?? 0}.</p> : null}
      {stats && (stats.gamesStarted || stats.gamesCompleted) ? <><p>Game totals (undated): {stats.gamesStarted} started · {stats.gamesCompleted} completed.</p>{Object.entries(stats.completionBreakdown).some(([, count]) => count > 0) ? <ul>{Object.entries(stats.completionBreakdown).filter(([, count]) => count > 0).map(([category, count]) => <li key={category}>{game.id === 'pairs' ? ({ easy: '6 pairs', standard: '8 pairs', more: '12 pairs' } as Record<string, string>)[category] ?? category : category.replaceAll('-', ' ')}: {count}</li>)}</ul> : null}</> : <p>{game.id === 'flags' ? 'Find your Flags results in recent play.' : 'No undated game totals yet.'}</p>}
    </div></details>
  })}
  <details className="zp-record-help"><summary>About these totals</summary><p>Recorded play begins when tracking started. Game totals may include earlier free play, without dates. The totals overlap and aren’t added together.</p></details>
</section>

export const PlayingJournal = ({ record, statistics, onAchievement }: { record: ProgressionRecord | null; statistics: GameStatistics[]; onAchievement: (id: string) => void }) => {
  const [filter, setFilter] = useState('accomplishments'), [date, setDate] = useState(''), [visible, setVisible] = useState(24)
  const entries = journalEntries(record)
  const dates = [...new Set(entries.map(entry => recordedDate(entry.occurredAt)))].sort().reverse()
  const filtered = entries.filter(entry => (!date || recordedDate(entry.occurredAt) === date) && (filter === 'all' || filter === 'accomplishments' && entry.kind !== 'visit' || filter === 'games' && ['game', 'daily'].includes(entry.kind) || filter === 'daily' && ['daily', 'table'].includes(entry.kind) || filter === entry.kind))
  const groups = new Map<string, typeof filtered>()
  for (const entry of filtered.slice(0, visible)) { const day = recordedDate(entry.occurredAt); groups.set(day, [...(groups.get(day) ?? []), entry]) }
  const bests = Object.entries(record?.bests ?? {}).flatMap(([key, best]) => { const label = describeBest(key, best.value); return label ? [{ key, ...best, ...label }] : [] })
  const recognized = achievements.filter(achievement => record?.achievements[achievement.id]?.recognizedAt && !record.achievements[achievement.id].unlockedAt)
  return <div className="zp-journal-spread">
    <section className="zp-journal-pages" aria-label="Your recorded activity">
      {dates.length ? <nav className="zp-journal-calendar" aria-label="Recent recorded dates">{dates.slice(0, 7).reverse().map(day => {
        const count = entries.filter(entry => recordedDate(entry.occurredAt) === day).length
        return <button type="button" key={day} aria-pressed={day === date} aria-label={`${journalDate(`${day}T12:00:00Z`)}, ${count} recorded entries`} onClick={() => { setDate(value => value === day ? '' : day); setVisible(24) }}><small>{new Intl.DateTimeFormat('en-GB', { timeZone: 'UTC', month: 'short' }).format(new Date(`${day}T12:00:00Z`))}</small><strong>{Number(day.slice(-2))}</strong><span aria-hidden="true">{count > 2 ? '✦' : '·'}</span></button>
      })}</nav> : null}
      <div className="zp-journal-controls"><label>Show<select value={filter} onChange={event => { setFilter(event.target.value); setVisible(24) }}><option value="accomplishments">Accomplishments</option><option value="all">All activity</option><option value="games">Games &amp; rounds</option><option value="daily">Daily Table</option><option value="best">Personal bests</option><option value="achievement">Emblems</option></select></label><label>Date<select value={date} onChange={event => { setDate(event.target.value); setVisible(24) }}><option value="">All recorded dates</option>{dates.map(day => <option key={day} value={day}>{journalDate(`${day}T12:00:00Z`)}</option>)}</select></label></div>
      {filtered.length ? [...groups].map(([day, dayEntries]) => <section className="zp-journal-day" key={day} aria-label={journalDate(`${day}T12:00:00Z`)}><h3><time dateTime={day}>{journalDate(`${day}T12:00:00Z`)}</time></h3><ol>{dayEntries.map(entry => <li key={entry.id} data-journal-kind={entry.kind}>
        {entry.achievementId || entry.kind === 'table' ? <AchievementEmblem reference={`achievement/${entry.achievementId ?? 'daily-table-first'}`} earned /> : entry.gameId ? <GameStamp gameId={entry.gameId} /> : null}
        <div><div className="zp-journal-entry-meta"><span>{entry.kind === 'achievement' ? 'Emblem' : entry.kind === 'table' ? 'Daily Table complete' : entry.kind === 'best' ? '✦ Personal best' : entry.kind === 'visit' ? 'Opened' : entry.kind === 'daily' ? 'Daily challenge' : entry.journeyWeek ? 'Weekly journey' : 'Finished'}</span><time dateTime={entry.occurredAt}>{journalTime(entry.occurredAt)}</time></div><h4>{entry.achievementId ? <button type="button" onClick={() => onAchievement(entry.achievementId!)}>{entry.title} <span aria-hidden="true">↗</span></button> : entry.title}</h4>{entry.kind !== 'achievement' ? <p>{entry.detail}</p> : null}</div>
      </li>)}</ol></section>) : <div className="zp-personal-empty"><span aria-hidden="true">✦</span><h3>{entries.length ? 'A quiet page.' : 'Your next chapter.'}</h3><p>{entries.length ? 'Try another date or view.' : 'Play a game to begin your journal.'}</p></div>}
      {filtered.length > visible ? <button type="button" className="zp-personal-more" onClick={() => setVisible(value => value + 24)}>Earlier entries ↓</button> : null}
      {recognized.length ? <details className="zp-journal-recognized"><summary>{recognized.length} undated emblems</summary><p>The original unlock dates weren’t recorded. These emblems stay outside your dated pages.</p><div>{recognized.map(achievement => <button type="button" key={achievement.id} onClick={() => onAchievement(achievement.id)}><AchievementEmblem reference={achievement.artworkRef!} earned /><span>{emblemName(achievement.id, achievement.title)}</span></button>)}</div></details> : null}
      <details className="zp-record-help"><summary>About your journal</summary><p>Up to 100 recent game events, plus kept emblems, bests and Daily Table records. Dates use UTC. Missing entries don’t mean you didn’t play. Older undated game totals are shown separately.</p></details>
    </section>
    <aside className="zp-journal-margin"><section className="zp-journal-bests" aria-labelledby="journal-bests-title"><h2 id="journal-bests-title">Personal bests</h2>{bests.length ? <ul>{bests.map(best => <li key={best.key}><GameStamp gameId={best.gameId} /><div><strong>{best.result}</strong><span>{best.label}</span><small>{journalDate(best.achievedAt, true)}</small></div></li>)}</ul> : <p>Your first results go here.</p>}<details className="zp-record-help"><summary>How bests compare</summary><p>Fifteen uses moves, Pairs uses turns per board size, and Flags uses scores per mode and region. A first result sets a best; a better later result is an improvement.</p></details></section><GameRecords record={record} statistics={statistics} /></aside>
  </div>
}
