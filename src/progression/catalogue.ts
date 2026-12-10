import type { GameId } from '../app/gameCatalogue.ts'
import type { ProgressionRecord } from './types.ts'
import { supportedChallenge } from '../daily/catalogue.ts'

type Requirement =
  | { type: 'completions'; gameId?: GameId; target: number }
  | { type: 'games-tried'; target: number }
  | { type: 'outcome'; gameId: GameId; outcome: string; target: number }
  | { type: 'daily-challenges' | 'daily-tables'; target: number }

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
]

export const achievementProgress = (record: ProgressionRecord, requirement: Requirement): number => {
  switch (requirement.type) {
    case 'games-tried': return Object.values(record.games).filter(game => game.started > 0).length
    case 'completions': return requirement.gameId ? record.games[requirement.gameId]?.completed ?? 0 : Object.values(record.games).reduce((sum, game) => sum + game.completed, 0)
    case 'outcome': return record.games[requirement.gameId]?.outcomes[requirement.outcome] ?? 0
    case 'daily-challenges': return Object.values(record.challenges).filter(challenge => supportedChallenge(challenge.definition)).length
    case 'daily-tables': return Object.keys(record.tables).length
  }
}

// Descriptors and entitlements only; game appearance continues to own pack selection.
export const cosmeticRewards = [
  { id: 'classic', kind: 'artwork-pack', artworkRef: 'solitaire/classic', availability: 'existing-free' },
  { id: 'heritage', kind: 'artwork-pack', artworkRef: 'solitaire/heritage', availability: 'existing-free' },
  { id: 'first-finish-mark', kind: 'keepsake', artworkRef: 'symbol/check', availability: 'achievement' },
] as const
