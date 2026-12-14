import { loadLocalProfile } from '../lib/localProfile'
import { StarBadge } from './StarBadge'
import { starPilot, useProfileStars } from './useProfileStars'
import { starAccent } from './collection'
import type { CSSProperties, MouseEvent } from 'react'
import { StarArtwork } from './StarBadge'
import { useProfileKeepsake } from './useProfileKeepsake'
import { AchievementEmblem } from '../components/AchievementEmblem'
import { emblemName } from '../progression/presentation'

export const HomeStar = ({ onOpen }: { onOpen: (event: MouseEvent<HTMLAnchorElement>) => void }) => {
  const stars = useProfileStars()
  const keepsake = useProfileKeepsake()
  const profile = loadLocalProfile()
  const worn = stars.visible ? stars.worn : null
  if (!starPilot || (!worn && !keepsake.selected)) return null
  return <div className="zp-home-collection"><a href="/profile/" onClick={onOpen} className="zp-home-star" data-home-star-setting={worn ? stars.setting.id : undefined} style={{ '--star-accent': stars.preferences.accent && worn ? starAccent(worn) : undefined } as CSSProperties}>
    <span className="zp-star-name">{profile?.displayName ?? 'Your games room'}{worn ? <StarBadge count={stars.count} worn={worn.id} /> : null}{keepsake.selected ? <span className="zp-profile-earned" aria-label={`Earned emblem: ${emblemName(keepsake.selected.id, keepsake.selected.title)}`}><AchievementEmblem reference={keepsake.selected.artworkRef ?? `achievement/${keepsake.selected.id}`} earned /></span> : null}</span>
    <span>{worn ? worn.name + ' · ' : ''}Your quiet corner <span aria-hidden="true">→</span></span>
  </a>{worn && stars.preferences.shelf && stars.favourites.length ? <div className="zp-home-jewel-shelf" aria-label="Your favourite jewels"><span>Your jewel shelf</span>{stars.favourites.map(stage => <a href={`/profile/?star_preview=${stage.id}`} key={stage.id} data-star-favourite={stage.id} aria-label={`Preview ${stage.name} in your profile`}><StarArtwork stage={stage} /><span>{stage.name}</span></a>)}</div> : null}</div>
}
