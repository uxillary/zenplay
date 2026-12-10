import { useEffect, useState } from 'react'
import { gameCatalogue } from '../app/gameCatalogue'
import { shouldHandleLinkClick, type AppNavigation } from '../app/navigation'
import { ARCHIVE_START, DAILY_VERSION, availableDate, dailyDefinitions, dailyDifficulty, formatDailyDate, shiftDate } from '../daily/catalogue'
import { useDailyData, useToday } from '../daily/useDailyData'
import { GameArtwork } from './GameArtwork'
import { DailyPlay } from './DailyPlay'

const notes: Record<string, string> = { sudoku: 'Let every number find its place.', 'word-search': 'A few familiar words, tucked away.', pairs: 'A small exercise in remembering.', fifteen: 'Find a little order, one tile at a time.' }
const dailyNavigation = (date?: string, game?: string): AppNavigation => ({ screen: 'daily', gameId: null, ...(date ? { dailyDate: date } : {}), ...(game ? { dailyGame: game, dailyVersion: DAILY_VERSION } : {}) })
const dailyHref = (date: string, game?: string) => `/daily/?${new URLSearchParams({ date, ...(game ? { game, v: DAILY_VERSION } : {}) })}`

const Table = ({ date, today, onNavigate }: { date: string; today: string; onNavigate: (navigation: AppNavigation) => void }) => {
  const data = useDailyData(date)
  const definitions = dailyDefinitions(date)
  const completed = definitions.filter(definition => data.record?.challenges[definition.id]).length
  const [message, setMessage] = useState('')
  return <div className="zp-daily">
    <nav className="zp-daily-nav" aria-label="Daily Table navigation"><a href="/" onClick={event => { if (shouldHandleLinkClick(event)) { event.preventDefault(); onNavigate({ screen: 'home', gameId: null }) } }}>← Games room</a><span>ZENPLAY <span aria-hidden="true">✦</span> DAILY EDITION</span><a href="/settings/" onClick={event => { if (shouldHandleLinkClick(event)) { event.preventDefault(); onNavigate({ screen: 'settings', gameId: null }) } }}>Display &amp; settings</a></nav>
    <header className="zp-daily-heading"><p className="zp-eyebrow"><time dateTime={date}>{formatDailyDate(date)}</time> · {date === today ? 'Today’s edition' : 'From the archive'}</p><h1 data-screen-heading tabIndex={-1}>The Daily Table<span aria-hidden="true">.</span></h1><p>Three small pleasures. All in your own time.</p>
      <div className="zp-daily-progress" role="status" aria-live="polite">{data.loading ? 'Opening your table…' : data.unavailable ? 'Local progress could not be read.' : <><progress max={3} value={completed} aria-label="Daily challenges completed" /><span>{completed} of 3 complete</span></>}</div>
    </header>
    {data.unavailable ? <p className="zp-daily-notice">Your records may be unavailable or use a newer version. Existing data is kept. Saved attempts can be checked when you open a puzzle.</p> : null}
    {completed === 3 ? <aside className="zp-daily-finished" aria-label="Daily Table complete"><span aria-hidden="true">✓</span><div><h2>A table well spent.</h2><p>All three, beautifully finished. Revisit them whenever you like.</p></div></aside> : null}
    <ol className="zp-daily-list">{definitions.map((definition, index) => {
      const game = gameCatalogue.find(game => game.id === definition.gameId)!
      const done = Boolean(data.record?.challenges[definition.id])
      const saved = data.saved.includes(definition.id)
      return <li key={definition.id} className={`zp-daily-puzzle ${done ? 'is-complete' : ''}`} data-daily-game={definition.gameId}>
        <div className="zp-daily-illustration"><GameArtwork id={game.id} /><span className="zp-daily-number" aria-hidden="true">0{index + 1}</span></div>
        <div className="zp-daily-puzzle__copy"><p className="zp-eyebrow">{dailyDifficulty(definition)}</p><h2>{game.name}</h2><p>{notes[game.id]}</p><p className="zp-daily-state">{done ? '✓ Completed' : 'Ready when you are'}{saved ? done ? ' · Another attempt saved' : ' · Attempt saved' : ''}</p>
          <a href={dailyHref(date, game.id)} onClick={event => { if (shouldHandleLinkClick(event)) { event.preventDefault(); onNavigate(dailyNavigation(date, game.id)) } }}>{saved ? 'Resume challenge' : done ? 'Play again' : 'Play challenge'}<span aria-hidden="true"> →</span><span className="sr-only">: {game.name}</span></a></div>
      </li>
    })}</ol>
    <section className="zp-daily-archive" aria-labelledby="daily-archive-title"><div className="zp-daily-archive__heading"><div><p className="zp-eyebrow">Always a place for you</p><h2 id="daily-archive-title">The archive</h2></div><p>No catching up required. Pick a day you fancy.</p></div>
      <div className="zp-daily-days">{Array.from({ length: 7 }, (_, index) => shiftDate(date, index - 3)).map(day => {
        const available = availableDate(day, today)
        const count = available ? dailyDefinitions(day).filter(definition => data.record?.challenges[definition.id]).length : 0
        const started = available && dailyDefinitions(day).some(definition => data.saved.includes(definition.id))
        const status = !available ? 'Unavailable' : data.loading || data.unavailable ? 'Progress unknown' : count === 3 ? 'Completed' : count ? `${count} of 3 complete` : started ? 'In progress' : 'Unplayed'
        return <button key={day} type="button" disabled={!available} aria-current={day === date ? 'date' : undefined} aria-label={`${formatDailyDate(day, true)}, ${status}`} onClick={() => onNavigate(dailyNavigation(day))}><span>{formatDailyDate(day, true)}</span><small>{status}</small></button>
      })}</div>
      <form onSubmit={event => { event.preventDefault(); const chosen = String(new FormData(event.currentTarget).get('date')); if (availableDate(chosen, today)) { setMessage(''); onNavigate(dailyNavigation(chosen)) } else setMessage('Choose an available day in the archive.') }}>
        <label htmlFor="daily-archive-date">Choose a date</label><input id="daily-archive-date" name="date" type="date" key={date} defaultValue={date} min={ARCHIVE_START} max={today} required /><button type="submit">Open table</button>{date !== today ? <a href="/daily/" onClick={event => { if (shouldHandleLinkClick(event)) { event.preventDefault(); onNavigate(dailyNavigation()) } }}>Back to today</a> : null}
      </form><p className="zp-daily-footnote">Archive begins {formatDailyDate(ARCHIVE_START, true)}. Dates use UTC. Unlimited attempts; your free-play games stay separate.</p>{message ? <p role="status">{message}</p> : null}
    </section>
  </div>
}

export const DailyTable = ({ navigation, onNavigate, onReady }: { navigation: AppNavigation; onNavigate: (navigation: AppNavigation) => void; onReady?: () => void }) => {
  useEffect(() => { onReady?.() }, [onReady, navigation.dailyDate, navigation.dailyGame, navigation.dailyVersion])
  const today = useToday()
  const date = navigation.dailyDate ?? today
  const definitions = availableDate(date, today) ? dailyDefinitions(date, navigation.dailyVersion ?? DAILY_VERSION) : []
  const challenge = definitions.find(definition => definition.gameId === navigation.dailyGame)
  if (!definitions.length || navigation.dailyGame !== undefined && (!navigation.dailyDate || !challenge)) return <section className="zp-daily zp-daily-unavailable"><h1 data-screen-heading tabIndex={-1}>This table isn’t available.</h1><p>Choose a day from {formatDailyDate(ARCHIVE_START, true)} through today. Older generator versions are kept only when supported; saved data is never silently replaced.</p><a href="/daily/" onClick={event => { if (shouldHandleLinkClick(event)) { event.preventDefault(); onNavigate(dailyNavigation()) } }}>Open today’s table</a></section>
  return challenge ? <DailyPlay key={challenge.id} definition={challenge} onBack={() => onNavigate(dailyNavigation(date))} /> : <Table key={date} date={date} today={today} onNavigate={onNavigate} />
}
