import { shouldHandleLinkClick } from '../app/navigation'
import { dailyDefinitions, formatDailyDate } from '../daily/catalogue'
import { useDailyData, useToday } from '../daily/useDailyData'
import { GameArtwork } from './GameArtwork'

export const DailyEntry = ({ onOpen }: { onOpen: () => void }) => {
  const today = useToday()
  const data = useDailyData(today)
  const definitions = dailyDefinitions(today)
  const completed = definitions.filter(definition => data.record?.challenges[definition.id]).length
  return <section className="zp-daily-entry" aria-labelledby="daily-entry-title">
    <div className="zp-daily-miniatures" aria-hidden="true">{definitions.map(definition => <span key={definition.id} className={data.record?.challenges[definition.id] ? 'is-complete' : ''}><GameArtwork id={definition.gameId} />{data.record?.challenges[definition.id] ? <b>✓</b> : null}</span>)}</div>
    <div><p className="zp-eyebrow">{formatDailyDate(today, true)}</p><h2 id="daily-entry-title">The Daily Table</h2><p>{data.loading ? 'Three puzzles' : data.unavailable ? 'Progress unavailable' : `${completed} of 3 complete`}</p></div>
    <a href="/daily/" onClick={event => { if (shouldHandleLinkClick(event)) { event.preventDefault(); onOpen() } }} className="zp-daily-entry__link">{definitions.some(definition => data.saved.includes(definition.id)) ? 'Resume table' : completed === 3 ? 'Play again' : 'Play'} <span aria-hidden="true">→</span></a>
  </section>
}
