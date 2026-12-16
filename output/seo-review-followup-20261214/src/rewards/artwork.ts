import type { CSSProperties } from 'react'
import manifest from './artwork.generated.json'
import { equippedReward, rewardSlots, type Reward } from './catalogue'
import type { ProgressionRecord } from '../progression/types'

type Asset = { approved: boolean; file: string; outputHash: string }
export const rewardArtworkUrl = (reward: Reward): string | null => {
  const asset = (manifest.assets as Record<string, Asset>)[reward.artworkRef]
  return asset?.approved && /^[a-z0-9-]+\.webp$/.test(asset.file) && /^[a-f0-9]{64}$/.test(asset.outputHash) ? `/rewards/${asset.file}?v=${asset.outputHash.slice(0, 12)}` : null
}
const colours: Record<string, string> = { 'laurel-back': '#244b3b', 'compass-back': '#243f58', 'twilight-felt': '#284c59', 'wine-velvet': '#542d40', 'bamboo-table': '#364d32', 'porcelain-table': '#29465e', 'botanical-paper': '#f3efdc', 'blueprint-paper': '#e9f0f4' }
export const rewardImage = (reward: Reward): string => {
  const url = rewardArtworkUrl(reward) ?? (reward.slot === 'solitaire-back' ? `/rewards/${reward.id}.svg` : null)
  return url ? `url("${url}")` : 'none'
}
export const rewardPreviewStyle = (reward: Reward): CSSProperties => ({ '--reward-colour': colours[reward.id], '--reward-image': rewardImage(reward) }) as CSSProperties
export const rewardAppearance = (record: ProgressionRecord | null, enabled = true): { attributes: Record<string, string>; style: CSSProperties } => {
  const attributes: Record<string, string> = {}, style: Record<string, string> = {}
  if (enabled) for (const slot of rewardSlots) {
    const reward = equippedReward(record, slot)
    if (reward) { attributes[`data-reward-${slot}`] = reward.id; style[`--reward-${slot}-image`] = rewardImage(reward) }
  }
  return { attributes, style: style as CSSProperties }
}
