import { RANKS, SUITS } from '../solitaire/model/types.ts'
import { cardName, cardsAt, isOrderedRun, transferLimit, type FreeCellBoard, type FreeCellMove } from './model.ts'

// Explain a rejected move using the same board and destination as the engine.
export const rejectedFreeCellMove = (board: FreeCellBoard, move: FreeCellMove): string => {
  const cards = cardsAt(board, move.from, move.cardId)
  if (!isOrderedRun(cards)) return 'Choose the exposed card, or a descending run in alternating colours.'
  if (move.to.type === 'cell') return cards.length > 1
    ? 'A free cell holds one card. Choose the last card in the run.'
    : 'That free cell is occupied. Choose an empty cell or a column.'
  if (move.to.type === 'foundation') {
    if (cards.length > 1) return 'Move cards to a foundation one at a time.'
    const suit = SUITS[move.to.index]
    const next = RANKS[board.foundations[move.to.index]?.length]
    return next ? `This foundation needs the ${cardName({ ...cards[0], suit, rank: next })} next.` : 'That foundation is complete. Choose another destination.'
  }
  const top = board.tableau[move.to.index]?.at(-1)
  if (top && (RANKS.indexOf(top.rank) !== RANKS.indexOf(cards[0].rank) + 1 || (top.suit === 'hearts' || top.suit === 'diamonds') === (cards[0].suit === 'hearts' || cards[0].suit === 'diamonds'))) {
    return `Build down in alternating colours. Choose a card one rank below the ${cardName(top)}.`
  }
  const limit = transferLimit(board, move.to)
  return `This run has ${cards.length} cards; the available space allows ${limit} here. Free a cell or column first.`
}
