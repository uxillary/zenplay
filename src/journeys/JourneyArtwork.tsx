import { journeyArtwork } from './artwork'
import { sceneForWeek, weekLabel } from './catalogue'

export const JourneyArtwork = ({ week, keepsake = false }: { week: string; keepsake?: boolean }) => <img className="zp-journey-art" src={`data:image/svg+xml,${encodeURIComponent(journeyArtwork(week, keepsake))}`} alt={`${keepsake ? sceneForWeek(week).keepsake : sceneForWeek(week).name}. ${weekLabel(week)}.`} width="960" height="600" />
