// Acceptance expectations, deliberately independent of the implementation's catalogue.
export const gameCases = [
  { id: 'solitaire', heading: 'Solitaire', selector: '.zen-solitaire-table', resume: true },
  { id: 'sudoku', heading: 'Sudoku', selector: '.sudoku-board', resume: true },
  { id: 'pairs', heading: 'Pairs', selector: '.pairs-grid', resume: true },
  { id: 'word-search', heading: 'Word Search', selector: '.word-search-grid', resume: true },
  { id: 'noughts-crosses', heading: 'Noughts & Crosses', selector: '.noughts-board', resume: false },
  { id: 'fifteen', heading: 'Fifteen Puzzle', selector: '.fifteen-board button[aria-disabled="false"]', resume: true },
  { id: 'mahjong', heading: 'Mahjong Solitaire', selector: '.mahjong-board', resume: true },
  { id: 'flags', heading: 'Flags Quiz', selector: '.flags-setup', resume: false },
].map(game => ({ ...game, path: `/games/${game.id}/` }))

export const utilityCases = [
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
]
export const pageCases = [{ path: '/', heading: 'Your games room.' }, ...gameCases, ...editorialCases, ...utilityCases]
