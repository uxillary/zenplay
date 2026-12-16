import type { GameId } from '../app/gameCatalogue.ts'
import { searchArticles } from './searchArticles.ts'

export const supportingArticles = [
  { id: 'sudoku-first-move', title: 'Find your first Sudoku move', summary: 'One empty square. Three checks. A reason for every number.', game: 'sudoku' },
  { id: 'choosing-a-game', title: 'Find a game for this moment', summary: 'Cards, tiles, words or numbers: choose the kind of attention you enjoy.', game: 'pairs' },
  { id: 'comfortable-play', title: 'Make room for comfortable play', summary: 'A practical guide to text, contrast, controls and quieter sessions.', game: 'mahjong' },
  ...searchArticles,
] as const

export const guidePath = (id: GameId) => `/guides/${id}/`
export const articlePath = (id: string) => `/discover/${id}/`
