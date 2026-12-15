import type { GameId } from '../app/gameCatalogue.ts'
import { searchArticles } from './searchArticles.ts'

export const supportingArticles = [
  { id: 'sudoku-first-move', title: 'Find your first Sudoku move', summary: 'One empty square. Three checks. A reason for every number.', game: 'sudoku' },
  { id: 'choosing-a-game', title: 'Find a game for this moment', summary: 'Choose cards, logic, matching, words, geography or two-player rounds. Filter for local resume, then go straight to a free game.', game: 'pairs' },
  { id: 'comfortable-play', title: 'Make room for comfortable play', summary: 'Use bigger text, larger pieces, contrast and tap or keyboard controls. Adjust sound and visible counts for a quieter game.', game: 'mahjong' },
  ...searchArticles,
] as const

export const guidePath = (id: GameId) => `/guides/${id}/`
export const articlePath = (id: string) => `/discover/${id}/`
