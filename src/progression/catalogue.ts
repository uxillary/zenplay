import type { GameId } from '../app/gameCatalogue.ts'
import type { ProgressionRecord } from './types.ts'
import { supportedChallenge } from '../daily/catalogue.ts'

export type Requirement =
  | { type: 'completions'; gameId?: GameId; target: number }
  | { type: 'games-tried'; target: number }
  | { type: 'outcome'; gameId: GameId; outcome: string; target: number }
  | { type: 'daily-challenges' | 'daily-tables'; target: number }
  | { type: 'games-finished' | 'favourite-finishes' | 'sudoku-grades' | 'pairs-sizes' | 'improved-games' | 'daily-games' | 'daily-dates'; target: number }

export type Achievement = {
  id: string
  title: string
  description: string
  requirement: Requirement
  artworkRef?: string
  rewardIds?: readonly string[]
}

export const achievements: readonly Achievement[] = [
  { id: 'first-finish', title: 'A lovely start', description: 'Complete your first game or round.', requirement: { type: 'completions', target: 1 }, rewardIds: ['first-finish-mark'] },
  { id: 'three-games', title: 'Room to explore', description: 'Try three different games, at your own pace.', requirement: { type: 'games-tried', target: 3 } },
  { id: 'sudoku-solved', title: 'Everything in its place', description: 'Solve a Sudoku puzzle.', requirement: { type: 'completions', gameId: 'sudoku', target: 1 } },
  { id: 'fifteen-three', title: 'Finding your rhythm', description: 'Solve three Fifteen puzzles, whenever you like.', requirement: { type: 'completions', gameId: 'fifteen', target: 3 } },
  { id: 'flags-practice', title: 'A world of learning', description: 'Finish a Flags practice session.', requirement: { type: 'outcome', gameId: 'flags', outcome: 'practice-completed', target: 1 } },
  { id: 'daily-first', title: 'A place at the table', description: 'Complete your first Daily Table challenge.', requirement: { type: 'daily-challenges', target: 1 } },
  { id: 'daily-table-first', title: 'A table well spent', description: 'Complete all three challenges on a Daily Table.', requirement: { type: 'daily-tables', target: 1 } },
  { id: 'daily-table-ten', title: 'Time well spent', description: 'Complete ten Daily Tables, on any days you choose.', requirement: { type: 'daily-tables', target: 10 } },
  { id: 'solitaire-first', title: 'A hand well played', description: 'Win a hand of Solitaire.', requirement: { type: 'outcome', gameId: 'solitaire', outcome: 'won', target: 1 } },
  { id: 'mahjong-first', title: 'A clear table', description: 'Clear a Mahjong Turtle board.', requirement: { type: 'outcome', gameId: 'mahjong', outcome: 'won', target: 1 } },
  { id: 'pairs-first', title: 'Made for each other', description: 'Find every pair on a Pairs board.', requirement: { type: 'outcome', gameId: 'pairs', outcome: 'won', target: 1 } },
  { id: 'word-search-first', title: 'Between the lines', description: 'Find every word in a Word Search puzzle.', requirement: { type: 'outcome', gameId: 'word-search', outcome: 'solved', target: 1 } },
  { id: 'fifteen-first', title: 'In good order', description: 'Solve a Fifteen puzzle.', requirement: { type: 'outcome', gameId: 'fifteen', outcome: 'solved', target: 1 } },
  { id: 'noughts-round', title: 'A friendly match', description: 'Finish a round of Noughts & Crosses.', requirement: { type: 'completions', gameId: 'noughts-crosses', target: 1 } },
  { id: 'noughts-computer', title: 'Your move, beautifully played', description: 'Win a Noughts & Crosses round against the computer.', requirement: { type: 'outcome', gameId: 'noughts-crosses', outcome: 'won', target: 1 } },
  { id: 'noughts-draw', title: 'Honours even', description: 'Finish a drawn round of Noughts & Crosses.', requirement: { type: 'outcome', gameId: 'noughts-crosses', outcome: 'draw', target: 1 } },
  { id: 'flags-classic', title: 'The world in colour', description: 'Finish a Classic Flags round.', requirement: { type: 'outcome', gameId: 'flags', outcome: 'classic-completed', target: 1 } },
  { id: 'flags-reverse', title: 'A different perspective', description: 'Finish a Reverse Flags round.', requirement: { type: 'outcome', gameId: 'flags', outcome: 'reverse-completed', target: 1 } },
  { id: 'all-games', title: 'Every room explored', description: 'Try all eight games, whenever you like.', requirement: { type: 'games-tried', target: 8 } },
  { id: 'four-finishes', title: 'A varied collection', description: 'Finish a game or round in four different games.', requirement: { type: 'games-finished', target: 4 } },
  { id: 'familiar-pleasure', title: 'A familiar pleasure', description: 'Finish five games or rounds in any one game, at your own pace.', requirement: { type: 'favourite-finishes', target: 5 } },
  { id: 'sudoku-spectrum', title: 'A change of pace', description: 'Record solved Sudoku puzzles at Easy, Medium and Hard.', requirement: { type: 'sudoku-grades', target: 3 } },
  { id: 'pairs-collection', title: 'Room to remember', description: 'Record a completed Pairs board at each of the three sizes.', requirement: { type: 'pairs-sizes', target: 3 } },
  { id: 'personal-best-first', title: 'Your own best', description: 'Improve a comparable personal best in free play.', requirement: { type: 'improved-games', target: 1 } },
  { id: 'personal-best-two', title: 'New possibilities', description: 'Improve comparable personal bests in two different games.', requirement: { type: 'improved-games', target: 2 } },
  { id: 'daily-four-games', title: 'Around the Daily Table', description: 'Complete Daily Table challenges in all four supported games.', requirement: { type: 'daily-games', target: 4 } },
  { id: 'daily-five-dates', title: 'Across the editions', description: 'Complete a Daily Table challenge from five different dates. Any dates count.', requirement: { type: 'daily-dates', target: 5 } },
].map(achievement => ({ ...achievement, artworkRef: `achievement/${achievement.id}` })) as readonly Achievement[]

export type AchievementCategory = 'First pleasures' | 'At the games table' | 'A little exploration' | 'Your own progress' | 'The Daily Table'
export const achievementCategory = (achievement: Achievement): AchievementCategory => {
  const type = achievement.requirement.type
  if (type.startsWith('daily-')) return 'The Daily Table'
  if (type === 'improved-games') return 'Your own progress'
  if (['games-tried', 'games-finished', 'favourite-finishes'].includes(type)) return 'A little exploration'
  if (['first-finish', 'solitaire-first', 'mahjong-first', 'pairs-first', 'word-search-first', 'fifteen-first', 'sudoku-solved', 'noughts-round'].includes(achievement.id)) return 'First pleasures'
  return 'At the games table'
}

export const isAchievementEarned = (value: ProgressionRecord['achievements'][string] | undefined): boolean => Boolean(value?.unlockedAt || value?.recognizedAt)

export const achievementEvidence = (achievement: Achievement): string => ['sudoku-grades', 'pairs-sizes', 'improved-games'].includes(achievement.requirement.type)
  ? 'Uses retained, dated gameplay evidence and new events. Older events that are no longer retained cannot add missing detail.'
  : achievement.requirement.type.startsWith('daily-') ? 'Uses recorded Daily Table completions. Replays count as attempts, with one accomplishment per challenge and date.'
    : 'Uses progression recorded since tracking began. Existing game statistics are shown separately in your journal.'

export const achievementProgress = (record: ProgressionRecord, requirement: Requirement): number => {
  switch (requirement.type) {
    case 'games-tried': return Object.values(record.games).filter(game => game.started > 0).length
    case 'completions': return requirement.gameId ? record.games[requirement.gameId]?.completed ?? 0 : Object.values(record.games).reduce((sum, game) => sum + game.completed, 0)
    case 'outcome': return record.games[requirement.gameId]?.outcomes[requirement.outcome] ?? 0
    case 'daily-challenges': return Object.values(record.challenges).filter(challenge => supportedChallenge(challenge.definition)).length
    case 'daily-tables': return Object.keys(record.tables).length
    case 'games-finished': return Object.values(record.games).filter(game => game.completed > 0).length
    case 'favourite-finishes': return Math.max(0, ...Object.values(record.games).map(game => game.completed))
    case 'sudoku-grades': return record.observations.sudokuDifficulties.length
    case 'pairs-sizes': return record.observations.pairsBoardSizes.length
    case 'improved-games': return record.observations.improvedGames.length
    case 'daily-games': return new Set(Object.values(record.challenges).filter(challenge => supportedChallenge(challenge.definition)).map(challenge => challenge.definition.gameId)).size
    case 'daily-dates': return new Set(Object.values(record.challenges).filter(challenge => supportedChallenge(challenge.definition)).map(challenge => challenge.definition.calendarDate)).size
  }
}

// Recognition never invents the original unlock date or replays an old toast.
export const evaluateAchievements = (record: ProgressionRecord, now: string, recognition = false): string[] => {
  const unlockedIds: string[] = []
  for (const achievement of achievements) {
    const previous = record.achievements[achievement.id]
    const progress = Math.min(achievement.requirement.target, Math.max(previous?.progress ?? 0, achievementProgress(record, achievement.requirement)))
    if (recognition && !previous && progress === 0) continue
    const alreadyEarned = isAchievementEarned(previous)
    const earned = alreadyEarned || progress >= achievement.requirement.target
    record.achievements[achievement.id] = { progress, ...(previous?.unlockedAt ? { unlockedAt: previous.unlockedAt } : {}), ...(previous?.recognizedAt ? { recognizedAt: previous.recognizedAt } : {}), ...(!alreadyEarned && earned ? recognition ? { recognizedAt: now } : { unlockedAt: now } : {}) }
    if (!alreadyEarned && earned && !recognition) {
      unlockedIds.push(achievement.id)
      for (const rewardId of achievement.rewardIds ?? []) record.entitlements[rewardId] = { unlockedAt: now, sourceAchievement: achievement.id }
    }
  }
  return unlockedIds
}

// Descriptors and entitlements only; game appearance continues to own pack selection.
export const cosmeticRewards = [
  { id: 'classic', kind: 'artwork-pack', artworkRef: 'solitaire/classic', availability: 'existing-free' },
  { id: 'heritage', kind: 'artwork-pack', artworkRef: 'solitaire/heritage', availability: 'existing-free' },
  { id: 'first-finish-mark', kind: 'keepsake', artworkRef: 'symbol/check', availability: 'achievement' },
] as const
