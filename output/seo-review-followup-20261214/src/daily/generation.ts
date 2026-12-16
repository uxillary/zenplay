import { seededRandom } from '../progression/challenges.ts'
import type { ChallengeDefinition } from '../progression/types.ts'
import { supportedChallenge } from './catalogue.ts'
import { createPairsState } from '../games/pairs/model/engine.ts'
import type { PairsBoardSize } from '../games/pairs/model/types.ts'
import { createShuffledFifteenState } from '../games/fifteen/model/engine.ts'
import { createSudokuState } from '../games/sudoku/model/engine.ts'
import { createWordSearchState } from '../games/wordSearch/model/engine.ts'

export const generateDailyState = (definition: ChallengeDefinition) => {
  if (!supportedChallenge(definition)) throw new Error('This challenge generator is unavailable')
  const random = seededRandom(definition.seed)
  switch (definition.gameId) {
    case 'sudoku': return createSudokuState(definition.contentId)
    case 'word-search': return createWordSearchState(definition.contentId)
    case 'pairs': return createPairsState(definition.difficulty as PairsBoardSize, random)
    case 'fifteen': return createShuffledFifteenState(random, definition.difficulty === 'gentle' ? 20 : 40)
    default: throw new Error('Unsupported daily game')
  }
}
