import type { AppNavigation } from '../app/navigation'
import type { ProgressionRecord } from '../progression/types'
import { useToday } from '../daily/useDailyData'
import { RoomIcon } from '../components/RoomIcon'
import { JourneyArtwork } from './JourneyArtwork'
import { useJourneyData } from './useJourneyData'
import { collectedJourneyRoutes, journeyTrails, journeyProgress, sceneForWeek, validWeek, weekLabel, weekOf } from './catalogue'
import { journeyHref as href, journeyLink as navigateLink } from './navigation'

export const JourneyEntry = () => {
  const today = useToday(), week = weekOf(today)
  const data = useJourneyData(week)
  if (!validWeek(week)) return null
  const trail = journeyTrails.find(option => journeyProgress(data.record, week, option).definitions.some(definition => data.saved.includes(definition.id))) ?? 'classic'
  const progress = journeyProgress(data.unavailable ? null : data.record, week, trail)
  const scene = sceneForWeek(week, trail)
  const saved = progress.definitions.some(definition => data.saved.includes(definition.id))
  return <section className="zp-weekly-entry" aria-label="Weekly puzzle journey"><JourneyArtwork week={week} trail={trail} /><div><p className="zp-eyebrow">This week’s journey</p><h2>{scene.name}</h2><p>{data.loading ? 'Four puzzles, at your own pace' : data.unavailable ? 'Progress unavailable' : progress.finished ? '✓ Your keepsake is collected' : `${progress.completed.length} of 4 stops complete · no deadline`}</p></div><a href={href(week, undefined, trail)}>{saved ? 'Continue journey' : progress.finished ? 'View journey' : 'Explore'} <RoomIcon name="arrow" /></a></section>
}

export const JourneyKeepsakes = ({ record, onNavigate, status = 'available' }: { record: ProgressionRecord | null; onNavigate: (navigation: AppNavigation) => void; status?: 'loading' | 'available' | 'unavailable' }) => {
  const routes = collectedJourneyRoutes(record)
  return <section className="zp-weekly-collection" aria-labelledby="journey-keepsakes-heading"><div className="zp-weekly-section-title"><h2 id="journey-keepsakes-heading">Journey keepsakes</h2><a href="/journeys/" onClick={navigateLink(onNavigate)}>Explore journeys <RoomIcon name="arrow" /></a></div>
    {status !== 'available' ? <p role="status">{status === 'loading' ? 'Opening your keepsakes…' : 'Your keepsakes can’t be opened right now. Your saved records are kept.'}</p>
      : routes.length ? <div className="zp-weekly-archive-grid">{routes.map(({ week, trail }) => <a href={href(week, undefined, trail)} key={week + ':' + trail} onClick={navigateLink(onNavigate, week, undefined, trail)}><JourneyArtwork week={week} trail={trail} keepsake /><strong>{sceneForWeek(week, trail).keepsake}</strong><span>{weekLabel(week)}</span><small>✓ Collected</small></a>)}</div>
        : <p>Finish all four stops on any route to bring home its illustrated keepsake.</p>}
  </section>
}
