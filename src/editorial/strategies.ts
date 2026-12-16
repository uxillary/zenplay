import type { GameId } from '../app/gameCatalogue.ts'

// Original editorial copy. Mechanics are checked against the local game rules.
export const strategies: Record<GameId, { answer: string; steps: string[]; example: string; mistake: string; deeper: string }> = {
  nonograms: {
    answer: 'Fill squares to match the numbered runs in every row and column. Separate runs with at least one empty square. The finished grid reveals a picture.',
    steps: ['Look for a line that fills its entire length. A 5 in a five-square line fills all five.', 'Mark known empty squares with crosses. Separate neighbouring runs before moving on.', 'Use each new mark to revisit the crossing row or column. Start with a 5 × 5 picture, then try 10 × 10.'],
    example: 'In five squares, the clue 3 1 needs three filled squares, one empty square and one filled square. There is no spare space, so the whole row is determined. A lone 3 in five squares always fills the centre square because every possible position overlaps there.',
    mistake: 'Reading 1 1 as two touching filled squares changes it into a run of 2. Leave at least one empty square between the groups. An undecided square is different from a square you have marked empty.',
    deeper: 'Overlap reveals squares shared by every possible placement of a run. Once a run reaches its required length, the squares directly before and after it must be empty. ZenPlay’s ten included pictures can be solved through row and column deductions. Hint reveals a square from the answer; Check only identifies contradictions with the clues.',
  },
  freecell: {
    answer: 'Build the four foundations from Ace to King. Arrange columns in descending alternating colours, using four single-card free cells to make room.',
    steps: ['Find the Aces and the cards covering them before making your first move.', 'Move an exposed card into a free cell only when you know what that space will uncover.', 'Open a column when possible. Any card can fill it, and leaving it empty temporarily makes longer transfers possible.'],
    example: 'A black 7 can receive a red 6 followed by a black 5. With one empty free cell and no empty columns, those two cards can move together. If every cell and column is occupied, only one card can move at a time.',
    mistake: 'An empty destination column cannot also be used as temporary storage for the same transfer. A run that fits on an occupied column may therefore be too long to move into an empty one.',
    deeper: 'All 52 cards are visible, so you can plan for buried cards. Keep useful spaces free, compare routes with Undo and try the same arrangement again with Replay deal. Hint offers a legal move rather than a solver or a guarantee that the shuffled deal is winnable.',
  },
  solitaire: {
    answer: 'Build down in alternating colours on the table, and up by suit on the four foundations. Uncover hidden cards to create more choices.',
    steps: ['Before drawing, scan for a move that turns over a hidden card.', 'An empty column needs a King. Decide which King and its attached sequence you could move there before making the gap.', 'Compare two legal moves by what each reveals, rather than by how long the moved stack is.'],
    example: 'A black 7 can take a red 6, including a correctly ordered stack below that 6. A red 7 cannot take it. Moving the 6 may expose a hidden card; moving an already exposed Ace to a foundation opens a different kind of space.',
    mistake: 'Sending every available card to a foundation immediately can remove a useful place to put another card. If a move closes off your next step, Undo lets you compare the alternatives.',
    deeper: 'Draw 1 exposes one new waste card at a time. Draw 3 exposes packets, so moving the top waste card can change which card is reachable next. ZenPlay offers both; a strategy that works in one draw mode may need a different order in the other. A deal is not guaranteed to be winnable.',
  },
  sudoku: {
    answer: 'Place 1–9 once in every row, column and 3 × 3 box. Each entry needs to satisfy all three at the same time.',
    steps: ['Choose a row, column or box with few gaps and list its missing numbers.', 'For each empty square, remove candidates already present in its row, column and box.', 'Place a number only when you can explain why it belongs there. Notes let you keep possibilities separate from entries.'],
    example: 'If a row needs 2 and 7, and the column through one gap already contains 7, that gap must be 2. The other gap is then 7. Check the boxes too; a contradiction means an earlier entry needs attention.',
    mistake: 'A number being absent from a row does not make it legal in every gap in that row. Check its column and box before entering it.',
    deeper: 'A hidden single is a number with only one possible position inside a unit, even when that square has other candidates. A naked pair is two squares in the same unit whose only candidates are the same two numbers; other squares in that unit cannot use either number. Neither technique requires guessing.',
  },
  pairs: {
    answer: 'Reveal two cards per turn and remember their positions. Matching cards stay visible; finish by finding every pair.',
    steps: ['Use a steady route across the board so each position has a place in your memory.', 'When the first card matches one you remember, use the second reveal to collect that pair.', 'If neither card is familiar, remember both locations before the cards turn back over.'],
    example: 'You saw a leaf in the upper-left corner. A later first reveal shows another leaf in the bottom row. Your second reveal can now return to the upper-left instead of exploring a new position.',
    mistake: 'Opening two new positions after recognising a match wastes an opportunity. Pause after the first reveal and check what you already know.',
    deeper: 'The 6-, 8- and 12-pair boards change how much location information you hold at once. Start small if you want to practise a consistent scanning pattern. Unlike Mahjong Solitaire, a hidden card is not blocked by neighbouring cards or layers.',
  },
  'word-search': {
    answer: 'Find the listed English words in straight lines. They can run across, down or diagonally, forwards or backwards.',
    steps: ['Choose a word with a distinctive first letter or repeated-letter pattern.', 'At each possible starting letter, check all eight straight directions for the next letter.', 'Select the first and last letters by tapping, dragging, or using the keyboard endpoints.'],
    example: 'For TREE, first find T, then check adjacent R letters. Follow that same direction for E and E. Turning a corner after R does not form a valid match.',
    mistake: 'Reading only left to right misses backwards words. Another common miss is using the right letters along a bent path instead of a straight line.',
    deeper: 'Crossings can help: a found word may supply letters for another word. Use the list to choose a new target instead of assuming each letter belongs to only one answer. The interface language and the vocabulary of a puzzle are separate; existing ZenPlay word grids and Daily challenges use English content.',
  },
  'noughts-crosses': {
    answer: 'Take turns marking an empty square. Make three of your marks in a row, column or diagonal before your opponent does.',
    steps: ['First look for a move that wins immediately.', 'If you cannot win now, block an opponent with two marks and one empty square in a line.', 'Then look for a fork: a move that creates two different winning threats for your next turn.'],
    example: 'With X in the top-left and top-middle squares and the top-right empty, X can finish the row there. If it is O’s turn and O has no immediate win, O must take that square to block.',
    mistake: 'Building your own line while ignoring an immediate opponent win loses the round. Check rows, columns and both diagonals each turn.',
    deeper: 'Noughts & Crosses and Tic-Tac-Toe are names for the same game. The centre touches four possible winning lines; a corner touches three. Those connections explain why central and corner moves are useful, but an immediate win or block takes priority. Two careful players can draw. ZenPlay supports a computer opponent or two players sharing one device.',
  },
  fifteen: {
    answer: 'Slide a tile next to the gap into that gap. Put 1–15 in reading order with the gap at the bottom right.',
    steps: ['Treat the gap as a route you can move around the board.', 'Build the top row, then work on the next row while trying to protect the completed area.', 'When a tile needs to turn a corner, cycle a small group around the gap instead of chasing the tile directly.'],
    example: 'If the gap is immediately right of tile 5, selecting 5 slides it right and leaves the gap where 5 was. A diagonal tile cannot enter the gap.',
    mistake: 'Putting one tile in place without leaving space for its neighbour can force you to undo that work. The last two tiles of a row often need to be arranged together before moving into position.',
    deeper: 'Manually swapping any two tiles can create an unsolvable arrangement. ZenPlay’s generated puzzles are solvable; you do not need to lift or swap tiles. Near the end, rotate the remaining small region and inspect the order rather than repeatedly breaking completed rows.',
  },
  mahjong: {
    answer: 'Remove matching pairs of free tiles. A tile must be uncovered and have its left or right long side open.',
    steps: ['Look at the layered board before choosing the first obvious pair.', 'Prefer a pair that uncovers a tile or opens a long side for another match.', 'When several identical tiles are free, compare which two removals release the most useful positions.'],
    example: 'Three identical bamboo tiles are free, but only two can be removed in one pair. If one sits above another tile, removing it may expose a new face. Choosing the two edge tiles instead may leave that layer blocked.',
    mistake: 'A visible face is not necessarily free. A tile above it or neighbours on both long sides can block it. Flowers match other flowers and seasons match other seasons; their pictures need not be identical.',
    deeper: 'Mahjong Solitaire is a single-player matching puzzle. Traditional multiplayer Mahjong has different rules, hands and scoring. Pairs also asks you to match, but tests memory of hidden positions instead of access through a layered layout. If a Mahjong board has no available match, use Undo to explore a different choice or start another board.',
  },
  flags: {
    answer: 'Match a flag to its country, or reverse the question and choose the flag for a country name.',
    steps: ['Begin with one region in Practice to reduce the number of unfamiliar designs.', 'Describe a flag in parts: stripe direction, colour order, then emblem or symbol.', 'After an incorrect answer, compare the displayed answer with the feature you used to decide.'],
    example: 'Ireland and Côte d’Ivoire both use vertical green, white and orange bands, but in opposite orders. Read the colours from the flag’s left edge; a general memory of three colours is not enough.',
    mistake: 'Colour alone can be an unreliable clue. Similar designs need stripe order, orientation or symbols, especially if colours are difficult to distinguish on your display.',
    deeper: 'Classic and Reverse use ten questions. Practice returns missed flags after other questions, giving you another chance to recognise them. Country names in this release are English labels; translating those labels later must preserve the country IDs used by the quiz. Unfinished Flags rounds are session-only.',
  },
}
