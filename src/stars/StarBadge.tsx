import amber from './artwork/amber.webp'
import emerald from './artwork/emerald.webp'
import nova from './artwork/nova.webp'
import roseQuartz from './artwork/rose-quartz.webp'
import peridot from './artwork/peridot.webp'
import aquamarine from './artwork/aquamarine.webp'
import garnet from './artwork/garnet.webp'
import opal from './artwork/opal.webp'
import moonstone from './artwork/moonstone.webp'
import amethyst from './artwork/amethyst.webp'
import sapphire from './artwork/sapphire.webp'
import tourmaline from './artwork/tourmaline.webp'
import aurora from './artwork/aurora.webp'
import solstice from './artwork/solstice.webp'
import starlight from './artwork/starlight.webp'
import eclipse from './artwork/eclipse.webp'
import nebula from './artwork/nebula.webp'
import supernova from './artwork/supernova.webp'
import polaris from './artwork/polaris.webp'
import celestial from './artwork/celestial.webp'
import { starStage, type StarStage } from './model'
import './profile-stars.css'

const artwork: Record<StarStage['id'], string> = { amber, 'rose-quartz': roseQuartz, peridot, aquamarine, emerald, garnet, opal, nova, moonstone, amethyst, sapphire, tourmaline, aurora, solstice, starlight, eclipse, nebula, supernova, polaris, celestial }
export const StarArtwork = ({ stage, className = '' }: { stage: StarStage; className?: string }) =>
  <img className={`zp-star-art ${className}`} src={artwork[stage.id]} width={320} height={320} alt="" aria-hidden="true" draggable={false} />

export const StarBadge = ({ count }: { count: number }) => {
  const stage = starStage(count)
  return stage ? <span className="zp-star-badge" data-profile-star={stage.id} role="img" aria-label={`${stage.name} profile decoration, ${count} ${count === 1 ? 'star' : 'stars'}`}><StarArtwork stage={stage} /></span> : null
}
