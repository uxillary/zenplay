import { useEffect, useState } from 'react'
import { gameCatalogue } from '../app/gameCatalogue'
import { shouldHandleLinkClick, type AppNavigation } from '../app/navigation'
import { shiftDate } from '../daily/dates'
import { useToday } from '../daily/useDailyData'
import { dailyDifficulty } from '../daily/catalogue'
import { DailyPlay } from '../components/DailyPlay'
import { GameArtwork } from '../components/GameArtwork'
import { RoomIcon } from '../components/RoomIcon'
import { useJourneyData } from './useJourneyData'
import { JourneyArtwork } from './JourneyArtwork'
import { JourneyRoutes } from './JourneyRoutes'
import { keepsakeSvg } from './artwork'
import { availableWeek, JOURNEY_START, journeyRouteDefinitions, isJourneyTrail, type JourneyTrail, journeyProgress, sceneForWeek, weekLabel, weekOf } from './catalogue'

import { journeyNavigation, journeyHref as href, journeyLink as navigateLink } from './navigation'

const JourneyTable = ({ week, today, trail, onNavigate }: { week: string; today: string; trail: JourneyTrail; onNavigate: (navigation: AppNavigation) => void }) => {
  const data = useJourneyData(week)
  const progress = journeyProgress(data.unavailable ? null : data.record, week, trail)
  const scene = sceneForWeek(week, trail)
  const [message, setMessage] = useState('')
  const [archiveDate, setArchiveDate] = useState(week)
  const otherWeeks = Array.from({ length: 5 }, (_, i) => shiftDate(week, -7 * (i + 1))).filter(item => availableWeek(item, today))
  const saveKeepsake = () => {
    try {
      const svg = keepsakeSvg(data.unavailable ? null : data.record, week, trail)
      const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml;charset=utf-8' }))
      const anchor = document.createElement('a')
      anchor.href = url; anchor.download = `zenplay-journey-${week}${trail === 'classic' ? '' : `-${trail}`}.svg`
      document.body.append(anchor); anchor.click(); anchor.remove()
      window.setTimeout(() => URL.revokeObjectURL(url), 1000)
      setMessage('Your keepsake is ready to save.')
    } catch { setMessage('The keepsake could not be saved. Your completed journey is kept.') }
  }
  return <div className="zp-weekly">
    <header className="zp-weekly-header"><div><p className="zp-eyebrow">Weekly puzzle journeys</p><h1 data-screen-heading tabIndex={-1}>{scene.name}<span aria-hidden="true">.</span></h1><p>{scene.description}</p><div className="zp-weekly-meta"><time dateTime={week}>{weekLabel(week)}</time><span>Four stops · any order · no deadline</span></div></div><JourneyArtwork week={week} trail={trail} /></header>
    <JourneyRoutes week={week} trail={trail} data={data} onNavigate={onNavigate} />
    <div className="zp-weekly-progress" role="status" aria-live="polite"><span>{data.loading ? 'Opening your journey…' : data.unavailable ? 'Progress unavailable · your saved attempts are kept' : progress.finished ? '✓ Every stop complete. Your keepsake is collected.' : `${progress.completed.length} of 4 stops complete`}</span><div className="zp-weekly-marks" aria-hidden="true">{progress.definitions.map(definition => <i key={definition.id} className={progress.completed.includes(definition.id) ? 'is-complete' : ''} />)}</div></div>
    <ol className="zp-weekly-stops" aria-label="Journey stops">{progress.definitions.map((definition, index) => {
      const game = gameCatalogue.find(game => game.id === definition.gameId)!
      const done = progress.completed.includes(definition.id), saved = data.saved.includes(definition.id)
      return <li className={done ? 'is-complete' : ''} key={definition.id} data-journey-step={index}>
        <div className="zp-weekly-stop-number" aria-hidden="true">{done ? '✓' : index + 1}</div>
        <div className="zp-weekly-stop-art"><GameArtwork id={game.id} /></div>
        <div className="zp-weekly-stop-copy"><p className="zp-eyebrow">{game.name}</p><h2>{scene.stops[index]}</h2><p>{dailyDifficulty(definition)}</p><span className="zp-weekly-stop-state">{data.loading || data.unavailable ? 'Progress unknown' : done ? saved ? '✓ Complete · replay saved' : '✓ Complete' : saved ? 'Saved attempt' : 'Ready when you are'}</span><a href={href(week, index, trail)} onClick={navigateLink(onNavigate, week, index, trail)}>{saved ? 'Resume' : done ? 'Play again' : 'Play'} <RoomIcon name="arrow" /><span className="sr-only">{game.name}, stop {index + 1}</span></a></div>
      </li>
    })}</ol>
    <section className={`zp-weekly-keepsake${progress.finished ? ' is-collected' : ''}`} aria-label={progress.finished ? 'Journey keepsake earned' : 'Your journey keepsake'}>
      <div className="zp-weekly-postcard"><JourneyArtwork week={week} keepsake trail={trail} /></div><div><p className="zp-eyebrow">{progress.finished ? 'Yours to keep' : 'A little something from the journey'}</p><h2>{progress.finished ? 'A journey to keep.' : scene.keepsake}</h2><p>{progress.finished ? 'Four puzzles finished, in your own time. This dated keepsake is waiting in Collections.' : 'Finish all four stops to collect this illustrated keepsake. It will still be here next week.'}</p><div className="zp-weekly-keepsake-actions">{progress.finished ? <><button type="button" className="zen-game-button" onClick={saveKeepsake}><RoomIcon name="download" />Save keepsake</button><a href="/collections/" onClick={event => { if (shouldHandleLinkClick(event)) { event.preventDefault(); onNavigate({ screen: 'collections', gameId: null }) } }}>View Collections <RoomIcon name="arrow" /></a></> : <span>{data.loading || data.unavailable ? 'Progress unknown' : `${progress.completed.length} of 4 stops complete`}</span>}</div></div>
    </section>
    {message ? <p role="status">{message}</p> : null}
    <section className="zp-weekly-archive" aria-labelledby="journey-archive-heading"><div className="zp-weekly-section-title"><h2 id="journey-archive-heading">Journeys stay with you</h2>{week !== weekOf(today) ? <a href={href(undefined, undefined, trail)} onClick={navigateLink(onNavigate, undefined, undefined, trail)}>This week <RoomIcon name="arrow" /></a> : null}</div>
      {otherWeeks.length ? <div className="zp-weekly-archive-grid">{otherWeeks.map(other => <a href={href(other, undefined, trail)} onClick={navigateLink(onNavigate, other, undefined, trail)} key={other}><JourneyArtwork week={other} trail={trail} /><strong>{sceneForWeek(other, trail).name}</strong><span>{weekLabel(other)}</span><small>{data.loading || data.unavailable ? 'Progress unknown' : journeyProgress(data.record, other, trail).finished ? '✓ Keepsake collected' : `${journeyProgress(data.record, other, trail).completed.length} of 4 stops complete`}</small></a>)}</div> : <p>A new journey arrives each Monday. Your unfinished journey stays open.</p>}
      {weekOf(today) > JOURNEY_START ? <form onSubmit={event => { event.preventDefault(); const chosen = weekOf(archiveDate); if (availableWeek(chosen, today)) { setMessage(''); onNavigate(journeyNavigation(chosen, undefined, trail)) } else setMessage('Choose a week that has already begun.') }}><label htmlFor="journey-archive-date">Choose a day from a past week</label><input type="date" id="journey-archive-date" value={archiveDate} min={JOURNEY_START} max={today} onChange={event => setArchiveDate(event.target.value)} required /><button type="submit">Open journey</button></form> : null}
      <details className="zp-record-help"><summary>About your journeys</summary><p>Each of the four routes has four stops, all open together, and its own keepsake. Come back in any order, with unlimited replays and no missed-day penalties. Past editions remain available from {weekLabel(JOURNEY_START).toLowerCase()}. Weeks begin on Monday in UTC. Familiar bundled puzzles rotate alongside seeded matching and sliding puzzles; the games keep their normal hints.</p><p>Journey attempts, Daily Tables and ordinary games save separately. Keepsakes are earned once for each completed edition, with no account or purchase required. Your recorded finishes and keepsakes stay on this device unless you choose to connect progress. Clearing browser data or resetting progression removes local records. Play offline once ZenPlay is ready for offline use.</p></details>
    </section>
  </div>
}

export const WeeklyJourneys = ({ navigation, onNavigate, onReady }: { navigation: AppNavigation; onNavigate: (navigation: AppNavigation) => void; onReady?: () => void }) => {
  const today = useToday(), week = navigation.journeyWeek ?? weekOf(today), trail = navigation.journeyTrail ?? 'classic'
  useEffect(() => { onReady?.() }, [onReady, navigation.journeyWeek, navigation.journeyStep, navigation.journeyTrail])
  const definitions = availableWeek(week, today) && isJourneyTrail(trail) ? journeyRouteDefinitions(week, trail) : []
  const step = navigation.journeyStep
  const definition = step !== undefined && /^[0-3]$/.test(step) ? definitions[Number(step)] : undefined
  if (!definitions.length || !isJourneyTrail(trail) || step !== undefined && (!navigation.journeyWeek || !definition)) return <section className="zp-weekly"><h1 data-screen-heading tabIndex={-1}>This journey isn’t available.</h1><p>Choose a week that has begun, from {weekLabel(JOURNEY_START).toLowerCase()}. Your saved attempts are kept.</p><a className="zen-game-button" href="/journeys/" onClick={navigateLink(onNavigate)}>Open this week’s journey</a></section>
  return definition ? <DailyPlay key={definition.id} definition={definition} onNavigate={onNavigate} onBack={() => onNavigate(journeyNavigation(week, undefined, trail))} /> : <JourneyTable key={`${week}:${trail}`} week={week} today={today} trail={trail} onNavigate={onNavigate} />
}
