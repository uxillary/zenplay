import { achievementProgress, achievements, isAchievementEarned, type Requirement } from '../progression/catalogue.ts'
import type { ProgressionRecord } from '../progression/types.ts'
import type { GameId } from '../app/gameCatalogue.ts'

export const rewardSlots = ['solitaire-back', 'solitaire-surface', 'mahjong-surface', 'puzzle-paper'] as const
export type RewardSlot = typeof rewardSlots[number]
export type Reward = {
  id: string; name: string; description: string; slot: RewardSlot; artworkRef: string
  games: readonly GameId[]; requirement: { achievementId: string } | Requirement
}
const paperGames: readonly GameId[] = ['sudoku', 'word-search']
export const rewards: readonly Reward[] = [
  { id: 'laurel-back', name: 'The Laurel', description: 'Ivory leaves, forest enamel and a quiet brass border.', slot: 'solitaire-back', games: ['solitaire'], requirement: { achievementId: 'solitaire-first' } },
  { id: 'compass-back', name: 'The Wayfarer', description: 'A little compass, woven into deep blue and warm gold.', slot: 'solitaire-back', games: ['solitaire'], requirement: { achievementId: 'three-games' } },
  { id: 'twilight-felt', name: 'Twilight cloth', description: 'Petrol blue with a fine, softly lit woven finish.', slot: 'solitaire-surface', games: ['solitaire'], requirement: { achievementId: 'daily-first' } },
  { id: 'wine-velvet', name: 'Claret velvet', description: 'A warm wine table with a subtle herringbone weave.', slot: 'solitaire-surface', games: ['solitaire'], requirement: { type: 'completions', target: 5 } },
  { id: 'bamboo-table', name: 'Bamboo study', description: 'Deep olive cloth, with a fine bamboo lattice beneath the tiles.', slot: 'mahjong-surface', games: ['mahjong'], requirement: { achievementId: 'mahjong-first' } },
  { id: 'porcelain-table', name: 'Porcelain room', description: 'A cool ink-blue weave that sets off the familiar ivory tiles.', slot: 'mahjong-surface', games: ['mahjong'], requirement: { achievementId: 'daily-table-first' } },
  { id: 'botanical-paper', name: 'Botanical paper', description: 'Warm writing paper with forest ink and sage accents.', slot: 'puzzle-paper', games: paperGames, requirement: { achievementId: 'sudoku-solved' } },
  { id: 'blueprint-paper', name: 'The Architect', description: 'Cool drafting paper, blue ink and precise powder-blue accents.', slot: 'puzzle-paper', games: paperGames, requirement: { achievementId: 'personal-best-two' } },
].map(reward => ({ ...reward, artworkRef: `reward/${reward.id}` })) as readonly Reward[]

export const slotName: Record<RewardSlot, string> = { 'solitaire-back': 'Solitaire card backs', 'solitaire-surface': 'Solitaire playing cloths', 'mahjong-surface': 'Mahjong tables', 'puzzle-paper': 'Puzzle papers' }
export const rewardProgress = (record: ProgressionRecord | null, reward: Reward): { value: number; target: number; description: string } => {
  if ('achievementId' in reward.requirement) {
    const achievementId = reward.requirement.achievementId
    const achievement = achievements.find(item => item.id === achievementId)!
    const state = record?.achievements[achievement.id]
    return { value: isAchievementEarned(state) ? achievement.requirement.target : Math.min(achievement.requirement.target, Math.max(state?.progress ?? 0, record ? achievementProgress(record, achievement.requirement) : 0)), target: achievement.requirement.target, description: achievement.description }
  }
  return { value: Math.min(reward.requirement.target, record ? achievementProgress(record, reward.requirement) : 0), target: reward.requirement.target, description: 'Finish five games or rounds in total, whenever you like.' }
}

// The existing progression record owns entitlement receipts. No game engine is involved.
export const evaluateRewards = (record: ProgressionRecord, now: string, recognition = false): string[] => {
  const unlocked: string[] = []
  for (const reward of rewards) {
    if (record.entitlements[reward.id]) continue
    const progress = rewardProgress(record, reward)
    if (progress.value < progress.target) continue
    record.entitlements[reward.id] = { unlockedAt: now, ...('achievementId' in reward.requirement ? { source: 'achievement' as const, sourceAchievement: reward.requirement.achievementId } : { source: 'gameplay' as const, sourceRequirement: 'completions/5' }), ...(recognition ? { recognisedFromHistory: true } : {}) }
    if (!recognition) unlocked.push(reward.id)
  }
  return unlocked
}

export const equippedReward = (record: ProgressionRecord | null, slot: RewardSlot): Reward | null => {
  const id = record?.equipment[slot]?.rewardId
  return id && record?.entitlements[id] ? rewards.find(reward => reward.id === id && reward.slot === slot) ?? null : null
}
