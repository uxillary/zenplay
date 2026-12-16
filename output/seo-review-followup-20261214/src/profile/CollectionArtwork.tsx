import { RoomIcon } from '../components/RoomIcon'
export const CollectionArtwork = ({ kind }: { kind: 'garden' | 'meadow' }) => <div className={`zp-bonus-art zp-bonus-art--${kind}`} aria-hidden="true">
  {kind === 'garden' ? <><span className="zp-bonus-card"><RoomIcon name="leaf" /></span><span className="zp-bonus-frame"><RoomIcon name="leaf" /></span></> : <span className="zp-bonus-frame"><RoomIcon name="profile" /></span>}
</div>
