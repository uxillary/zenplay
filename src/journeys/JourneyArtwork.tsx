import { journeyArtwork } from './artwork'
import { sceneForWeek, weekLabel, type JourneyTrail } from './catalogue'

export const JourneyArtwork = ({ week, keepsake = false, trail = 'classic' }: { week: string; keepsake?: boolean; trail?: JourneyTrail }) => <img className="zp-journey-art" src={`data:image/svg+xml,${encodeURIComponent(journeyArtwork(week, keepsake, trail))}`} alt={`${keepsake ? sceneForWeek(week, trail).keepsake : sceneForWeek(week, trail).name}. ${weekLabel(week)}.`} width="960" height="600" />
