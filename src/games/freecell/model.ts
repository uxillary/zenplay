import { RANKS, SUITS, type Card } from '../solitaire/model/types.ts'

export type FreeCellBoard = { tableau: Card[][]; cells: (Card | null)[]; foundations: Card[][] }
export type FreeCellState = FreeCellBoard & { initial: FreeCellBoard; history: FreeCellBoard[]; moves: number }
export type FreeCellLocation = { type: 'tableau' | 'cell' | 'foundation'; index: number }
export type FreeCellMove = { from: FreeCellLocation; to: FreeCellLocation; cardId: string }
const rank = (card: Card) => RANKS.indexOf(card.rank)
const red = (card: Card) => card.suit === 'hearts' || card.suit === 'diamonds'
export const cardName = (card: Card) => `${card.rank === 'A' ? 'Ace' : card.rank === 'J' ? 'Jack' : card.rank === 'Q' ? 'Queen' : card.rank === 'K' ? 'King' : card.rank} of ${card.suit}`
export const sameLocation = (a: FreeCellLocation, b: FreeCellLocation) => a.type === b.type && a.index === b.index
const copy = (board: FreeCellBoard): FreeCellBoard => ({ tableau: board.tableau.map(pile => [...pile]), cells: [...board.cells], foundations: board.foundations.map(pile => [...pile]) })
export const isFreeCellWon = (board: FreeCellBoard) => board.foundations.every(pile => pile.length === 13)
export const createFreeCell = (random: () => number = Math.random): FreeCellState => {
  const deck: Card[] = SUITS.flatMap(suit => RANKS.map(rank => ({ id: `${suit}-${rank}`, suit, rank, faceUp: true })))
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[deck[i], deck[j]] = [deck[j], deck[i]]
  }
  const board: FreeCellBoard = { tableau: Array.from({ length: 8 }, () => []), cells: [null, null, null, null], foundations: [[], [], [], []] }
  deck.forEach((card, i) => board.tableau[i % 8].push(card))
  return { ...board, initial: copy(board), history: [], moves: 0 }
}
export const replayFreeCell = (state: FreeCellState): FreeCellState => ({ ...copy(state.initial), initial: copy(state.initial), history: [], moves: 0 })
export const cardsAt = (board: FreeCellBoard, from: FreeCellLocation, cardId?: string): Card[] => {
  if (!Number.isInteger(from.index) || from.index < 0) return []
  if (from.type === 'cell') {
    const card = board.cells[from.index]
    return card && (!cardId || card.id === cardId) ? [card] : []
  }
  if (from.type !== 'tableau') return []
  const pile = board.tableau[from.index]
  if (!pile?.length) return []
  const start = cardId ? pile.findIndex(card => card.id === cardId) : pile.length - 1
  return start >= 0 ? pile.slice(start) : []
}
export const isOrderedRun = (cards: Card[]) => cards.length > 0 && cards.every((card, i) => i === 0 || rank(cards[i - 1]) === rank(card) + 1 && red(cards[i - 1]) !== red(card))
// An empty destination is unavailable as temporary storage during a supermove.
export const transferLimit = (board: FreeCellBoard, to: FreeCellLocation) => (board.cells.filter(card => !card).length + 1) * 2 ** board.tableau.filter((pile, index) => !pile.length && !(to.type === 'tableau' && to.index === index)).length
export const canMoveFreeCell = (board: FreeCellBoard, move: FreeCellMove): boolean => {
  if (sameLocation(move.from, move.to) || !Number.isInteger(move.to.index) || move.to.index < 0) return false
  const cards = cardsAt(board, move.from, move.cardId)
  if (!isOrderedRun(cards)) return false
  const first = cards[0]
  if (move.to.type === 'cell') return move.to.index < 4 && cards.length === 1 && board.cells[move.to.index] === null
  if (move.to.type === 'foundation') {
    const pile = board.foundations[move.to.index]
    return !!pile && cards.length === 1 && first.suit === SUITS[move.to.index] && rank(first) === pile.length
  }
  const pile = board.tableau[move.to.index]
  const last = pile?.at(-1)
  return !!pile && cards.length <= transferLimit(board, move.to) && (!last || rank(last) === rank(first) + 1 && red(last) !== red(first))
}
export const moveFreeCell = (state: FreeCellState, move: FreeCellMove): FreeCellState => {
  if (!canMoveFreeCell(state, move)) return state
  const board = copy(state)
  const cards = cardsAt(state, move.from, move.cardId)
  if (move.from.type === 'cell') board.cells[move.from.index] = null
  else board.tableau[move.from.index].splice(-cards.length)
  if (move.to.type === 'cell') board.cells[move.to.index] = cards[0]
  else board[move.to.type === 'tableau' ? 'tableau' : 'foundations'][move.to.index].push(...cards)
  return { ...board, initial: state.initial, history: [...state.history.slice(-199), copy(state)], moves: state.moves + 1 }
}
export const undoFreeCell = (state: FreeCellState): FreeCellState => {
  const previous = state.history.at(-1)
  return previous ? { ...copy(previous), initial: state.initial, history: state.history.slice(0, -1), moves: state.moves - 1 } : state
}
export const foundationMove = (board: FreeCellBoard, from: FreeCellLocation, cardId: string): FreeCellMove | null => {
  const card = cardsAt(board, from, cardId)[0]
  if (!card) return null
  const move: FreeCellMove = { from, to: { type: 'foundation', index: SUITS.indexOf(card.suit) }, cardId }
  return canMoveFreeCell(board, move) ? move : null
}
export const freeCellHint = (board: FreeCellBoard): FreeCellMove | null => {
  const sources: { from: FreeCellLocation; cardId: string }[] = [
    ...board.tableau.flatMap((pile, index) => pile.map(card => ({ from: { type: 'tableau' as const, index }, cardId: card.id }))),
    ...board.cells.flatMap((card, index) => card ? [{ from: { type: 'cell' as const, index }, cardId: card.id }] : []),
  ]
  for (const source of sources) {
    const move = foundationMove(board, source.from, source.cardId)
    if (move) return move
  }
  for (const source of sources) for (let index = 0; index < 8; index++) {
    // Moving an entire column to another empty column changes no options.
    if (source.from.type === 'tableau' && !board.tableau[index].length && board.tableau[source.from.index][0].id === source.cardId) continue
    const move: FreeCellMove = { ...source, to: { type: 'tableau', index } }
    if (canMoveFreeCell(board, move)) return move
  }
  for (const source of sources) if (source.from.type === 'tableau') for (let index = 0; index < 4; index++) {
    const move: FreeCellMove = { ...source, to: { type: 'cell', index } }
    if (canMoveFreeCell(board, move)) return move
  }
  return null
}
const object = (value: unknown): value is Record<string, unknown> => !!value && typeof value === 'object' && !Array.isArray(value)
const isCard = (value: unknown): value is Card => object(value) && SUITS.includes(value.suit as Card['suit']) && RANKS.includes(value.rank as Card['rank']) && value.id === `${value.suit}-${value.rank}` && value.faceUp === true
export const isFreeCellBoard = (raw: unknown): raw is FreeCellBoard => {
  if (!object(raw) || !Array.isArray(raw.tableau) || raw.tableau.length !== 8 || !raw.tableau.every(pile => Array.isArray(pile) && pile.every(isCard))
    || !Array.isArray(raw.cells) || raw.cells.length !== 4 || !raw.cells.every(card => card === null || isCard(card))
    || !Array.isArray(raw.foundations) || raw.foundations.length !== 4 || !raw.foundations.every((pile, index) => Array.isArray(pile) && pile.length <= 13 && pile.every((card, i) => isCard(card) && card.suit === SUITS[index] && rank(card) === i))) return false
  const cards = [...raw.tableau.flat(), ...raw.cells.filter(Boolean), ...raw.foundations.flat()] as Card[]
  return cards.length === 52 && new Set(cards.map(card => card.id)).size === 52
}
export const isFreeCellState = (raw: unknown): raw is FreeCellState => {
  if (!object(raw)) return false
  const { moves, initial, history } = raw
  return isFreeCellBoard(raw) && Number.isSafeInteger(moves) && (moves as number) >= 0 && isFreeCellBoard(initial)
    && initial.cells.every(card => card === null) && initial.foundations.every(pile => pile.length === 0)
    && initial.tableau.every((pile, i) => pile.length === (i < 4 ? 7 : 6))
    && Array.isArray(history) && history.length <= 200 && history.length <= (moves as number) && history.every(isFreeCellBoard)
}
