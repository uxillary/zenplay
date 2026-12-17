import { useEffect, useState } from 'react'
import { gameCatalogue } from '../app/gameCatalogue'
import { shouldHandleLinkClick, type AppNavigation } from '../app/navigation'
import { ARCHIVE_START, DAILY_VERSION, availableDate, dailyDefinitions, dailyDifficulty, formatDailyDate, shiftDate } from '../daily/catalogue'
import { useDailyData, useToday } from '../daily/useDailyData'
import { GameArtwork } from './GameArtwork'
import { DailyPlay } from './DailyPlay'
import { GameStamp } from './GameStamp'
import { AchievementEmblem } from './AchievementEmblem'
import './daily-table-polish.css'

const calendarPart = (date: string, part: 'day' | 'weekday' | 'month') => new Intl.DateTimeFormat('en-GB', { timeZone: 'UTC', ...(part === 'day' ? { day: 'numeric' } : part === 'weekday' ? { weekday: 'short' } : { month: 'short' }) }).format(new Date(`${date}T12:00:00Z`))
const dailyNavigation = (date?: string, game?: string): AppNavigation => ({ screen: 'daily', gameId: null, ...(date ? { dailyDate: date } : {}), ...(game ? { dailyGame: game, dailyVersion: DAILY_VERSION } : {}) })
const dailyHref = (date: string, game?: string) => `/daily/?${new URLSearchParams({ date, ...(game ? { game, v: DAILY_VERSION } : {}) })}`

const Table = ({ date, today, onNavigate }: { date: string; today: string; onNavigate: (navigation: AppNavigation) => void }) => {
  const data = useDailyData(date)
  const definitions = dailyDefinitions(date)
  const completed = definitions.filter(definition => data.record?.challenges[definition.id]).length
  const [message, setMessage] = useState('')
  return <div className="zp-daily dt-polished">

    <header className="zp-daily-heading"><time className="zp-daily-date" dateTime={date} aria-label={formatDailyDate(date)}><span>{calendarPart(date, 'weekday')}</span><strong>{calendarPart(date, 'day')}</strong><small>{calendarPart(date, 'month')} {date.slice(0,4)}</small></time><div><p className="zp-eyebrow">{date === today ? 'Today’s edition' : 'From the archive'}</p><h1 data-screen-heading tabIndex={-1}>The Daily Table<span aria-hidden="true">.</span></h1>
      <div className="zp-daily-progress" role="status" aria-live="polite">{data.loading ? 'Opening your table…' : data.unavailable ? 'Progress unavailable' : <><div className="zp-daily-miniatures" aria-hidden="true">{definitions.map(definition => <span key={definition.id} className={data.record?.challenges[definition.id] ? 'is-complete' : ''}><GameStamp gameId={definition.gameId} />{data.record?.challenges[definition.id] ? <b>✓</b> : null}</span>)}</div><span>{completed} of 3 complete</span></>}</div></div>
    </header>
    {data.unavailable ? <p className="zp-daily-notice">Your records can’t be opened. Your saved games are kept.</p> : null}
    {completed === 3 ? <aside className="zp-daily-finished" aria-label="Daily Table complete"><AchievementEmblem reference="achievement/daily-table-first" earned /><div><p className="zp-eyebrow">Edition complete</p><h2>A table well spent.</h2><p>✓ All three complete.</p></div></aside> : null}
    <div className="dt-table-label"><h2>Three little challenges</h2><span>Choose any puzzle · take your time</span></div>
    <ol className="zp-daily-list">{definitions.map((definition, index) => {
      const game = gameCatalogue.find(game => game.id === definition.gameId)!
      const done = Boolean(data.record?.challenges[definition.id])
      const saved = data.saved.includes(definition.id)
      const state = data.loading || data.unavailable ? 'unknown' : done ? 'complete' : saved ? 'saved' : 'ready'
      return <li key={definition.id} className={`zp-daily-puzzle ${done ? 'is-complete' : ''}`} data-daily-game={definition.gameId} data-daily-state={state}>
        <div className="zp-daily-illustration"><GameArtwork id={game.id} /><span className="zp-daily-number" aria-hidden="true">{done ? '✓' : `0${index + 1}`}</span></div>
        <div className="zp-daily-puzzle__copy"><h2>{game.name}</h2><p className="zp-daily-difficulty">{dailyDifficulty(definition)}</p><p className="zp-daily-state"><span className="dt-state-mark" aria-hidden="true">{state === 'unknown' ? '·' : done ? '✓' : saved ? '◐' : '○'}</span>{state === 'unknown' ? data.loading ? 'Opening…' : 'Progress unavailable' : done && saved ? 'Saved replay' : done ? 'Complete' : saved ? 'In progress' : 'Ready to play'}</p>
          <a href={dailyHref(date, game.id)} onClick={event => { if (shouldHandleLinkClick(event)) { event.preventDefault(); onNavigate(dailyNavigation(date, game.id)) } }}>{saved ? 'Resume' : done ? 'Play again' : 'Play'}<span aria-hidden="true"> →</span><span className="sr-only">: {game.name}{done && saved ? ', saved replay' : ''}</span></a></div>
      </li>
    })}</ol>
    <section className="zp-daily-archive" aria-labelledby="daily-archive-title"><div className="zp-daily-archive__heading"><h2 id="daily-archive-title">Other days</h2>{date !== today ? <a href="/daily/" onClick={event => { if (shouldHandleLinkClick(event)) { event.preventDefault(); onNavigate(dailyNavigation()) } }}>Today →</a> : null}</div>
      <div className="zp-daily-days">{Array.from({ length: 7 }, (_, index) => shiftDate(date, index - 3)).map(day => {
        const available = availableDate(day, today)
        const count = available ? dailyDefinitions(day).filter(definition => data.record?.challenges[definition.id]).length : 0
        const started = available && dailyDefinitions(day).some(definition => data.saved.includes(definition.id))
        const status = !available ? 'Unavailable' : data.loading || data.unavailable ? 'Progress unknown' : count === 3 ? 'Completed' : count ? `${count} of 3 complete` : started ? 'In progress' : 'Unplayed'
        const badge = !available ? '—' : data.loading || data.unavailable ? '?' : count === 3 ? '✓' : count ? `${count}/3` : started ? 'Saved' : ''
        return <button key={day} type="button" disabled={!available} aria-current={day === date ? 'date' : undefined} aria-label={`${calendarPart(day,'weekday')} ${formatDailyDate(day, true)}${badge ? ` ${badge}` : ''}, ${status}`} onClick={() => onNavigate(dailyNavigation(day))}><span className="zp-calendar-weekday">{calendarPart(day,'weekday')}</span>{' '}<strong>{calendarPart(day,'day')}</strong>{' '}<span>{calendarPart(day,'month')}</span>{available && !data.loading && !data.unavailable ? <span className="dt-day-marks" aria-hidden="true">{Array.from({ length: 3 }, (_, i) => <i key={i} className={i < count ? 'is-complete' : ''} />)}</span> : null}{' '}<small>{badge}</small></button>
      })}</div>
      <form onSubmit={event => { event.preventDefault(); const chosen = String(new FormData(event.currentTarget).get('date')); if (availableDate(chosen, today)) { setMessage(''); onNavigate(dailyNavigation(chosen)) } else setMessage('Choose an available day in the archive.') }}>
        <label htmlFor="daily-archive-date">Choose a date</label><input id="daily-archive-date" name="date" type="date" key={date} defaultValue={date} min={ARCHIVE_START} max={today} required /><button type="submit">Open table</button>{date !== today ? <a href="/daily/" onClick={event => { if (shouldHandleLinkClick(event)) { event.preventDefault(); onNavigate(dailyNavigation()) } }}>Back to today</a> : null}
      </form><details className="zp-record-help"><summary>About the Daily Table</summary><p>Three puzzles each day, with unlimited replays. Past tables stay available from {formatDailyDate(ARCHIVE_START, true)}. Dates use UTC. Daily attempts and free-play saves stay separate.</p></details>{message ? <p role="status">{message}</p> : null}
    </section>
  </div>
}

export const DailyTable = ({ navigation, onNavigate, onReady }: { navigation: AppNavigation; onNavigate: (navigation: AppNavigation) => void; onReady?: () => void }) => {
  useEffect(() => { onReady?.() }, [onReady, navigation.dailyDate, navigation.dailyGame, navigation.dailyVersion])
  const today = useToday()
  const date = navigation.dailyDate ?? today
  const definitions = availableDate(date, today) ? dailyDefinitions(date, navigation.dailyVersion ?? DAILY_VERSION) : []
  const challenge = definitions.find(definition => definition.gameId === navigation.dailyGame)
  if (!definitions.length || navigation.dailyGame !== undefined && (!navigation.dailyDate || !challenge)) return <section className="zp-daily zp-daily-unavailable"><h1 data-screen-heading tabIndex={-1}>This table isn’t available.</h1><p>Choose a date from {formatDailyDate(ARCHIVE_START, true)} through today. Your saved attempts are kept.</p><a href="/daily/" onClick={event => { if (shouldHandleLinkClick(event)) { event.preventDefault(); onNavigate(dailyNavigation()) } }}>Open today’s table</a></section>
  return challenge ? <DailyPlay key={challenge.id} definition={challenge} onNavigate={onNavigate} onBack={() => onNavigate(dailyNavigation(date))} /> : <Table key={date} date={date} today={today} onNavigate={onNavigate} />
}
