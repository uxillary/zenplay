import type { AppNavigation } from '../app/navigation'
import type { ProgressionRecord } from '../progression/types'
import { useToday } from '../daily/useDailyData'
import { RoomIcon } from '../components/RoomIcon'
import { JourneyArtwork } from './JourneyArtwork'
import { useJourneyData } from './useJourneyData'
import { collectedJourneyWeeks, journeyProgress, sceneForWeek, validWeek, weekLabel, weekOf } from './catalogue'
import { journeyHref as href, journeyLink as navigateLink } from './navigation'

export const JourneyEntry = () => {
  const today = useToday(), week = weekOf(today)
  const data = useJourneyData(week)
  if (!validWeek(week)) return null
  const progress = journeyProgress(data.unavailable ? null : data.record, week)
  const scene = sceneForWeek(week)
  const saved = progress.definitions.some(definition => data.saved.includes(definition.id))
  return <section className="zp-weekly-entry" aria-label="Weekly puzzle journey"><JourneyArtwork week={week} /><div><p className="zp-eyebrow">This week’s journey</p><h2>{scene.name}</h2><p>{data.loading ? 'Four puzzles, at your own pace' : data.unavailable ? 'Progress unavailable' : progress.finished ? '✓ Your keepsake is collected' : `${progress.completed.length} of 4 stops complete · no deadline`}</p></div><a href={href(week)}>{saved ? 'Continue journey' : progress.finished ? 'View journey' : 'Explore'} <RoomIcon name="arrow" /></a></section>
}

export const JourneyKeepsakes = ({ record, onNavigate, status = 'available' }: { record: ProgressionRecord | null; onNavigate: (navigation: AppNavigation) => void; status?: 'loading' | 'available' | 'unavailable' }) => {
  const weeks = collectedJourneyWeeks(record)
  return <section className="zp-weekly-collection" aria-labelledby="journey-keepsakes-heading"><div className="zp-weekly-section-title"><h2 id="journey-keepsakes-heading">Journey keepsakes</h2><a href="/journeys/" onClick={navigateLink(onNavigate)}>Explore journeys <RoomIcon name="arrow" /></a></div>{status !== 'available' ? <p role="status">{status === 'loading' ? 'Opening your keepsakes…' : 'Your keepsakes can’t be opened right now. Your saved records are kept.'}</p> : weeks.length ? <div className="zp-weekly-archive-grid">{weeks.map(week => <a href={href(week)} key={week} onClick={navigateLink(onNavigate, week)}><JourneyArtwork week={week} keepsake /><strong>{sceneForWeek(week).keepsake}</strong><span>{weekLabel(week)}</span><small>✓ Collected</small></a>)}</div> : <p>Finish a weekly journey to bring home an illustrated keepsake.</p>}</section>
}
