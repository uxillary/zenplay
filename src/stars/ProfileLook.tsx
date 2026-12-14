import { StarArtwork } from './StarBadge'
import type { StarStage } from './model'
import type { StarSetting } from './presentation'
import type { Achievement } from '../progression/catalogue'
import { AchievementEmblem } from '../components/AchievementEmblem'
import { emblemName } from '../progression/presentation'

export const ProfileLook = ({ name, stage, setting, keepsake, label, preview = false }: { name?: string; stage: StarStage | null; setting: StarSetting; keepsake?: Achievement | null; label: string; preview?: boolean }) =>
  <div className="zp-profile-look" data-look-setting={setting.id}>
    <span>{label}</span>
    <div className="zp-stars-tryon" data-star-tryon={preview ? stage?.id : undefined} role="img" aria-label={`${preview ? 'Preview' : 'Current profile'}: ${name ?? 'Your games room'}${stage ? ', ' + stage.name : ', free profile'}${keepsake ? ', earned emblem ' + emblemName(keepsake.id, keepsake.title) : ''}`}>
      <span className="zp-stars-mini-avatar" aria-hidden="true">{name?.slice(0, 1).toUpperCase() ?? 'Y'}</span>
      <strong>{name ?? 'Your games room'}{stage ? <span className="zp-stars-mini-badge"><StarArtwork stage={stage} /></span> : null}{keepsake ? <span className="zp-profile-earned"><AchievementEmblem reference={keepsake.artworkRef ?? `achievement/${keepsake.id}`} earned /></span> : null}</strong>
    </div>
    <small>{preview ? 'Appearance preview · ' : ''}{setting.name}{keepsake ? ' · Earned emblem' : ''}</small>
  </div>
