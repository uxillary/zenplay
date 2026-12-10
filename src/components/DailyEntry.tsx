import { shouldHandleLinkClick } from '../app/navigation'
import { dailyDefinitions, formatDailyDate } from '../daily/catalogue'
import { useDailyData, useToday } from '../daily/useDailyData'

export const DailyEntry = ({ onOpen }: { onOpen: () => void }) => {
  const today = useToday()
  const data = useDailyData(today)
  const definitions = dailyDefinitions(today)
  const completed = definitions.filter(definition => data.record?.challenges[definition.id]).length
  return <section className="zp-daily-entry" aria-labelledby="daily-entry-title">
    <span className="zp-daily-entry__mark" aria-hidden="true">✦</span>
    <div><p className="zp-eyebrow">{formatDailyDate(today, true)} · A little time, at your pace</p><h2 id="daily-entry-title">The Daily Table</h2><p>{data.loading ? 'Three puzzles for a little time to yourself.' : data.unavailable ? 'Local progress is unavailable. You can still play.' : `${completed} of 3 complete · ${completed === 3 ? 'Yours to revisit.' : 'Yours to enjoy, whenever you like.'}`}</p></div>
    <a href="/daily/" onClick={event => { if (shouldHandleLinkClick(event)) { event.preventDefault(); onOpen() } }} className="zp-daily-entry__link">{definitions.some(definition => data.saved.includes(definition.id)) ? 'Continue the table' : completed === 3 ? 'Revisit the table' : 'Take a seat'} <span aria-hidden="true">→</span></a>
  </section>
}
