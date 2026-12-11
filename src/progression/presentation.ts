// Display copy only. Stable IDs, full requirements and earned records do not change.
import { gameCatalogue, type GameId } from '../app/gameCatalogue.ts'
import type { Reward } from '../rewards/catalogue.ts'
import type { ProgressionRecord } from './types.ts'
export const emblemName = (id: string, title: string): string => ({ 'sudoku-solved': 'In its place', 'noughts-computer': 'Your move', 'daily-four-games': 'Around the table', 'daily-five-dates': 'Across the editions' } as Record<string, string>)[id] ?? title
export const accessoryRequirement = (id: string): string => ({
  'laurel-back': 'Win a Solitaire hand', 'compass-back': 'Try three games', 'twilight-felt': 'Finish a daily challenge', 'wine-velvet': 'Finish five games or rounds',
  'bamboo-table': 'Clear a Mahjong board', 'porcelain-table': 'Complete a Daily Table', 'botanical-paper': 'Solve a Sudoku', 'blueprint-paper': 'Improve bests in two games',
} as Record<string, string>)[id] ?? 'View the requirement'

export const rewardPlayTarget = (reward: Reward, record: ProgressionRecord | null): { href: string; label: string } => {
  const owned = Boolean(record?.entitlements[reward.id])
  if (!owned && 'achievementId' in reward.requirement && reward.requirement.achievementId.startsWith('daily-')) return { href: '/daily/', label: 'Daily Table' }
  const gameId = !owned && reward.id === 'blueprint-paper'
    ? (['fifteen', 'pairs', 'flags'] as GameId[]).find(id => !record?.observations.improvedGames.includes(id)) ?? 'fifteen'
    : reward.games[0]
  const game = gameCatalogue.find(game => game.id === gameId)!
  return { href: game.target, label: `Play ${game.name}` }
}
