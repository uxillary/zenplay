import type { Rank, Suit } from '../../games/solitaire/model/types'
import { suitPaths } from '../../games/solitaire/ui/cardArtwork'

// Static teaching diagrams only. The live hand and its card renderer stay separate.
export const Pip = ({ suit, x, y, size }: { suit: Suit; x: number; y: number; size: number }) => (
  <svg x={x} y={y} width={size} height={size} style={{ width: size, height: size }} viewBox="0 0 100 100"><path d={suitPaths[suit]} fill="currentColor" /></svg>
)
export const TeachingCard = ({ rank, suit, x, y }: { rank: Exclude<Rank, 'J' | 'Q' | 'K'>; suit: Suit; x: number; y: number }) => (
  <g transform={`translate(${x} ${y})`} className={suit === 'hearts' || suit === 'diamonds' ? 'zp-help-card is-red' : 'zp-help-card'}>
    <rect width="50" height="70" rx="4" className="zp-help-card__paper" />
    <text x="5" y="17" fontSize="17" fontWeight="700" fill="currentColor">{rank}</text>
    <Pip suit={suit} x={5} y={20} size={10} />
    <Pip suit={suit} x={13} y={33} size={35} />
  </g>
)
export const Arrow = () => <path d="M61 44h20m-6-6 6 6-6 6" className="zp-help-arrow" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
