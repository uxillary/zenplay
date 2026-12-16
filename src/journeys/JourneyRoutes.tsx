import type { AppNavigation } from '../app/navigation'
import type { DailyData } from '../daily/useDailyData'
import { journeyTrails, journeyProgress, sceneForWeek, type JourneyTrail } from './catalogue'
import { journeyHref, journeyLink } from './navigation'
import { JourneyArtwork } from './JourneyArtwork'

export const JourneyRoutes = ({ week, trail, data, onNavigate }: { week: string; trail: JourneyTrail; data: DailyData; onNavigate: (navigation: AppNavigation) => void }) => <section className="zp-weekly-routes" aria-labelledby="journey-routes-heading">
  <div className="zp-weekly-section-title"><h2 id="journey-routes-heading">Choose your route</h2><p>Four puzzles per route. Each keeps its own progress.</p></div>
  <div className="zp-weekly-route-grid">{journeyTrails.map(option => {
    const route = sceneForWeek(week, option), progress = journeyProgress(data.unavailable ? null : data.record, week, option)
    const saved = progress.definitions.some(definition => data.saved.includes(definition.id))
    return <a key={option} data-journey-trail={option} href={journeyHref(week, undefined, option)} onClick={journeyLink(onNavigate, week, undefined, option)} aria-current={option === trail ? 'page' : undefined}>
      <JourneyArtwork week={week} trail={option} /><strong>{route.name}{option === trail ? <span className="zp-weekly-route-selected" aria-hidden="true">✓</span> : null}</strong>
      <span>{option === 'classic' ? 'Easy Sudoku · 6 pairs' : option === 'orchard' ? 'Easy Sudoku · 8 pairs' : option === 'riverside' ? 'Medium Sudoku · 8 pairs' : 'Medium Sudoku · 12 pairs'}</span>
      <small>{data.loading || data.unavailable ? 'Progress unknown' : progress.finished ? '✓ Keepsake collected' : `${progress.completed.length} of 4 complete${saved ? ' · Resume' : ''}`}</small>
    </a>
  })}</div>
</section>
