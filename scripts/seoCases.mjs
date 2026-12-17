import { sceneForWeek, weekOf } from '../src/journeys/catalogue.ts'
// Route expectations are independent; the weekly title follows the current UTC edition.
export const gameCases = [
  { id: 'solitaire', heading: 'Solitaire', selector: '.zen-solitaire-table', resume: true },
  { id: 'freecell', heading: 'FreeCell', selector: '.zen-freecell-table', resume: true },
  { id: 'sudoku', heading: 'Sudoku', selector: '.sudoku-board', resume: true },
  { id: 'pairs', heading: 'Pairs', selector: '.pairs-grid', resume: true },
  { id: 'word-search', heading: 'Word Search', selector: '.word-search-grid', resume: true },
  { id: 'noughts-crosses', heading: 'Noughts & Crosses', selector: '.noughts-board', resume: false },
  { id: 'fifteen', heading: 'Fifteen Puzzle', selector: '.fifteen-board button[aria-disabled="false"]', resume: true },
  { id: 'mahjong', heading: 'Mahjong Solitaire', selector: '.mahjong-board', resume: true },
  { id: 'flags', heading: 'Flags Quiz', selector: '.flags-setup', resume: false },
  { id: 'nonograms', heading: 'Nonograms', selector: '.np-board', resume: true },
].map(game => ({ ...game, path: `/games/${game.id}/` }))

export const utilityCases = [
  { path: '/journeys/', heading: 'Weekly puzzle journeys', runtimeHeading: `${sceneForWeek(weekOf(new Date().toISOString().slice(0,10))).name}.` },
    { path: '/achievements/', heading: 'The Achievement Cabinet', runtimeHeading: 'Your cabinet.' },
    { path: '/journal/', heading: 'Your Playing Journal', runtimeHeading: 'Your journal.' },
    { path: '/collections/', heading: 'Your Personal Collections', runtimeHeading: 'Your collections.' },
  { path: '/daily/', heading: 'The Daily Table', runtimeHeading: 'The Daily Table.' },
  { path: '/settings/', heading: 'Settings' }, { path: '/profile/', heading: 'Profile' },
  { path: '/support/', heading: 'Support ZenPlay', runtimeHeading: 'Keep a good thing going.' }, { path: '/install/', heading: 'Install ZenPlay' },
  { path: '/privacy/', heading: 'Privacy notice' },
  { path: '/profile-stars/terms/', heading: 'Profile-star payment policy' },
]

export const editorialCases = [
  { path: '/discover/', heading: 'A little know-how.A new way to play.' },
  ...gameCases.map(game => ({ path: `/guides/${game.id}/`, heading: `How to play${game.heading}.` })),
  { path: '/discover/sudoku-first-move/', heading: 'Find your first Sudoku move.' },
  { path: '/discover/choosing-a-game/', heading: 'Find a game for this moment.' },
  { path: '/discover/comfortable-play/', heading: 'Make room for comfortable play.' },
  { path: '/discover/offline-games-no-ads/', heading: 'Free offline puzzle games with no ads.' },
  { path: '/discover/install-games-phone-computer/', heading: 'How to install ZenPlay on your phone or computer.' },
  { path: '/discover/solitaire-draw-1-vs-draw-3/', heading: 'Solitaire Draw 1 vs Draw 3: which should you choose?' },
  { path: '/discover/solitaire-no-more-moves/', heading: 'Stuck in Solitaire? What to check before a new deal.' },
  { path: '/discover/mahjong-free-tiles/', heading: 'Why is my Mahjong tile blocked? Free tiles explained.' },
  { path: '/discover/sudoku-notes-and-candidates/', heading: 'How to use Sudoku notes without guessing.' },
  { path: '/discover/word-search-tips/', heading: 'Word search tips: find diagonal and backwards words.' },
  { path: '/discover/fifteen-puzzle-last-two-tiles/', heading: '15 puzzle: why the last two tiles can seem impossible.' },
  { path: '/discover/tic-tac-toe-strategy/', heading: 'Tic-Tac-Toe strategy: wins, blocks and forks.' },
  { path: '/discover/learn-country-flags/', heading: 'How to learn country flags without memorising everything at once.' },
  { path: '/discover/daily-puzzle-games/', heading: 'Free daily puzzle games without streak pressure.' },
  { path: '/discover/freecell-moving-stacks/', heading: 'How many cards can you move in FreeCell?' },
  { path: '/discover/freecell-vs-solitaire/', heading: 'FreeCell vs Solitaire: which card game should you try?' },
  { path: '/discover/pairs-memory-game-strategy/', heading: 'Pairs memory game: how to remember card positions.' },
  { path: '/discover/solitaire-rules-cheat-sheet/', heading: 'Printable Solitaire rules: a Klondike cheat sheet.' },
  { path: '/discover/mahjong-vs-mahjong-solitaire/', heading: 'Mahjong vs Mahjong Solitaire: what is the difference?' },
  { path: '/discover/sudoku-vs-word-search/', heading: 'Sudoku vs Word Search: which puzzle should you try?' },
  { path: '/discover/browser-game-saves/', heading: 'Do browser games save progress without an account?' },
  { path: '/discover/sudoku-mistakes-no-duplicates/', heading: 'Why is my Sudoku number wrong with no duplicates?' },
  { path: '/discover/similar-country-flags/', heading: 'Similar country flags: how to tell them apart.' },
  { path: '/discover/printable-word-searches/', heading: 'Free printable word searches with answers.' },
  { path: '/discover/printable-sudoku-large-print/', heading: 'Free printable Sudoku with answers.' },
  { path: '/discover/sudoku-pointing-pairs/', heading: 'Sudoku pointing pairs: locked candidates explained.' },
  { path: '/discover/nonogram-overlap-technique/', heading: 'Nonogram overlap technique: find a move without guessing.' },
]
export const pageCases = [{ path: '/', heading: 'Your games room.' }, ...gameCases, ...editorialCases, ...utilityCases]
