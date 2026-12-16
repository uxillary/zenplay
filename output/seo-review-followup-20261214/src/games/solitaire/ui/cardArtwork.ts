import { SUITS, type Card, type Rank, type Suit } from '../model/types.ts'
import { classicArtwork, type SolitaireArtworkPack } from './artworkPack.ts'

// One set of vector silhouettes serves the centre pips, corner indices and empty foundations.
export const suitPaths: Record<Suit, string> = {
  hearts: 'M50 89C42 81 10 59 10 35 10 14 35 8 50 27 65 8 90 14 90 35 90 59 58 81 50 89Z',
  diamonds: 'M50 5 92 50 50 95 8 50Z',
  clubs: 'M35 92Q46 80 43 68C32 78 14 72 10 59 5 43 18 31 34 34 27 22 35 7 50 7 65 7 73 22 66 34 82 31 95 43 90 59 86 72 68 78 57 68Q54 80 65 92Z',
  spades: 'M50 7C39 23 10 40 10 59c0 18 23 24 35 7-1 12-5 19-14 25h38c-9-6-13-13-14-25 12 17 35 11 35-7C90 40 61 23 50 7Z',
}

export type PipPlacement = { x: number; y: number; size?: number; inverted?: boolean }
const p = (x: number, y: number, inverted = false): PipPlacement => ({ x, y, inverted })

// Coordinates use a 360 × 540 card, with room for both corner indices.
export const numberedPips: Record<Exclude<Rank, 'J' | 'Q' | 'K'>, readonly PipPlacement[]> = {
  A: [{ x: 180, y: 270, size: 154 }],
  '2': [p(180, 150), p(180, 390, true)],
  '3': [p(180, 135), p(180, 270), p(180, 405, true)],
  '4': [p(115, 150), p(245, 150), p(115, 390, true), p(245, 390, true)],
  '5': [p(115, 150), p(245, 150), p(180, 270), p(115, 390, true), p(245, 390, true)],
  '6': [p(115, 130), p(245, 130), p(115, 270), p(245, 270), p(115, 410, true), p(245, 410, true)],
  '7': [p(115, 130), p(245, 130), p(180, 195), p(115, 270), p(245, 270), p(115, 410, true), p(245, 410, true)],
  '8': [p(115, 130), p(245, 130), p(180, 195), p(115, 270), p(245, 270), p(180, 345, true), p(115, 410, true), p(245, 410, true)],
  '9': [p(115, 115), p(245, 115), p(115, 215), p(245, 215), p(180, 270), p(115, 325, true), p(245, 325, true), p(115, 425, true), p(245, 425, true)],
  '10': [p(115, 115), p(245, 115), p(180, 180), p(115, 215), p(245, 215), p(115, 325, true), p(245, 325, true), p(180, 360, true), p(115, 425, true), p(245, 425, true)],
}

export const courtCardAsset = (card: Card, artwork: SolitaireArtworkPack = classicArtwork): string | null => {
  const rank = card.rank === 'J' ? 'jack' : card.rank === 'Q' ? 'queen' : card.rank === 'K' ? 'king' : null
  if (!rank) return null
  const id = `${rank}_of_${card.suit}`
  return artwork.available && !artwork.available.includes(id)
    ? courtCardAsset(card, classicArtwork)
    : `${artwork.courtRoot}/${id}.${artwork.courtFormat}${artwork.revision ? `?v=${artwork.revision}` : ''}`
}

// An empty foundation accepts any Ace. Symbols are guides for missing suits and
// are reassigned after an Ace is placed in a different slot.
export const foundationGuideSuits = (foundations: readonly (readonly Card[])[]): (Suit | null)[] => {
  const occupied = new Set(foundations.flatMap((pile) => pile.length ? [pile[0].suit] : []))
  const available = SUITS.filter((suit) => !occupied.has(suit))
  return foundations.map((pile) => pile.length ? null : available.shift() ?? null)
}
