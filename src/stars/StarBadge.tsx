import { starArtworkUrl } from './artwork'
import type { StarStage } from './model'
import { wornStar } from './collection'
import './profile-stars.css'


export const StarArtwork = ({ stage, className = '' }: { stage: StarStage; className?: string }) =>
  <img className={`zp-star-art ${className}`} src={starArtworkUrl(stage)} width={320} height={320} alt="" aria-hidden="true" draggable={false} />

export const StarBadge = ({ count, worn = null }: { count: number; worn?: string | null }) => {
  const stage = wornStar(count, worn)
  return stage ? <span className="zp-star-badge" data-profile-star={stage.id} role="img" aria-label={`${stage.name} profile decoration, ${count} ${count === 1 ? 'star' : 'stars'}`}><StarArtwork stage={stage} /></span> : null
}
