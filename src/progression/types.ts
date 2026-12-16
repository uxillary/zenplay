import type { GameId } from '../app/gameCatalogue.ts'

export type SessionContext = {
  difficulty?: string
  mode?: string
  puzzleId?: string
  boardSize?: string
  region?: string
  layout?: string
  challengeId?: string
  calendarDate?: string
  journeyWeek?: string
}

// Only values the engines actually expose. A quiz result is never a win/loss.
export type GameResult =
  | { gameId: 'solitaire'; outcome: 'won'; moves: number }
  | { gameId: 'freecell'; outcome: 'won'; moves: number }
  | { gameId: 'mahjong'; outcome: 'won'; moves: number; layout: 'turtle' }
  | { gameId: 'fifteen'; outcome: 'solved'; moves: number }
  | { gameId: 'nonograms'; outcome: 'solved'; puzzleId: string; size: 5 | 10; moves: number; hintsUsed: number }
  | { gameId: 'sudoku'; outcome: 'solved'; puzzleId: string; difficulty: 'easy' | 'medium' | 'hard' }
  | { gameId: 'word-search'; outcome: 'solved'; puzzleId: string; theme: string; wordsFound: number }
  | { gameId: 'pairs'; outcome: 'won'; boardSize: 'easy' | 'standard' | 'more'; turns: number }
  | { gameId: 'noughts-crosses'; outcome: 'won' | 'lost' | 'draw' | 'two-player-win'; mode: 'computer' | 'two-players'; difficulty?: 'easy' | 'standard'; winner: 'X' | 'O' | null; moves: number }
  | { gameId: 'flags'; outcome: 'completed'; mode: 'classic' | 'reverse'; region: string; correct: number; questions: number }
  | { gameId: 'flags'; outcome: 'completed'; mode: 'practice'; region: string; learned: number; additionalAttempts: number }

export type GameplayEvent =
  | { type: 'game-started'; gameId: GameId; sessionId: string; context: SessionContext }
  | ({ type: 'game-completed'; sessionId: string; challenge?: ChallengeDefinition } & GameResult)

export type ChallengeDefinition = {
  journeyWeek?: string
  journeyStep?: number
  id: string
  calendarDate: string
  timezone: 'UTC'
  gameId: GameId
  seed: number
  difficulty: string
  generatorVersion: string
  // Immutable reference to a bundled puzzle or versioned generator input.
  contentId: string
  completionRule: 'finish' | 'solve-or-win'
}

export type ProgressionRecord = {
  continuity?: { base: ProgressionRecord; events: Record<string, { event: GameplayEvent; at: string }> }
  schemaVersion: 4
  // No account ID. These identities can be mapped explicitly by future opt-in sync.
  playerId: string
  revision: number
  updatedAt: string
  receipts: Record<string, { startedAt?: string; completedAt?: string }>
  games: Partial<Record<GameId, { started: number; completed: number; outcomes: Record<string, number> }>>
  bests: Record<string, { value: number; sessionId: string; achievedAt: string }>
  achievements: Record<string, { progress: number; unlockedAt?: string; recognizedAt?: string }>
  observations: {
    sudokuDifficulties: ('easy' | 'medium' | 'hard')[]
    pairsBoardSizes: ('easy' | 'standard' | 'more')[]
    improvedGames: GameId[]
  }
  entitlements: Record<string, { unlockedAt: string; sourceAchievement?: string; source?: 'achievement' | 'gameplay' | 'legacy'; sourceRequirement?: string; recognisedFromHistory?: boolean }>
  equipment: Partial<Record<import('../rewards/catalogue.ts').RewardSlot, { rewardId: string; equippedAt: string }>>
  challenges: Record<string, { definition: ChallengeDefinition; completedAt: string; firstSessionId: string; attemptsCompleted: number }>
  tables: Record<string, { completedAt: string; challengeIds: string[]; catalogueVersion: string }>
  // Recent playing history is bounded; receipts deliberately are not (deduplication).
  history: ({ id: string; occurredAt: string } & (GameplayEvent | { type: 'personal-best-improved'; gameId: GameId; sessionId: string; metric: string; value: number } | { type: 'challenge-completed'; gameId: GameId; sessionId: string; challengeId: string } | { type: 'daily-table-completed'; calendarDate: string }))[]
}
