import type { GameId } from '../app/gameCatalogue.ts'
import { followupArticles } from './followupArticles.ts'
import { cardGameArticles } from './cardGameArticles.ts'
import { resourceArticles } from './resourceArticles.ts'
import { choiceAndSaveArticles } from './choiceAndSaveArticles.ts'
import { troubleshootingArticles } from './troubleshootingArticles.ts'
import { printableArticles } from './printableArticles.ts'
import { sudokuResourceArticles } from './sudokuResourceArticles.ts'
import { nonogramArticles } from './nonogramArticles.ts'

export type SearchArticle = {
  id: string; title: string; summary: string; game: GameId; answer: string
  sections: { title: string; paragraphs?: string[]; steps?: string[]; example?: string; flags?: string[]; lesson?: 'freecell-capacity' | 'solitaire-rules' | 'fifteen-check' | 'word-search-print' | 'sudoku-print' | 'pointing-pair' | 'nonogram-line' | 'mahjong-free'; diagram?: { columns: 3 | 4; cells: string[]; label: string; caption: string; highlight?: number[] } }[]
  related: string[]; games?: GameId[]
  destination?: { path: '/daily/'; label: string }
  references?: { title: string; url: string }[]
}

// Original teaching copy, checked against ZenPlay's actual rules and controls.
// Keep one page per distinct question; the existing guides own general rules.
export const searchArticles: SearchArticle[] = [
  {
    id: 'offline-games-no-ads', title: 'Free offline puzzle games with no ads', game: 'pairs',
    summary: 'Choose a quiet card, number or word game. Learn what works without Wi-Fi, how to prepare before a trip and where your progress is saved.',
    answer: 'ZenPlay offers ten free browser games without adverts. Open it online first and wait for “ZenPlay is ready to play offline.” Then check your chosen game without a connection before you leave.',
    games: ['pairs', 'sudoku', 'solitaire', 'word-search'],
    sections: [
      { title: 'Which game suits the time you have?', paragraphs: ['For a small matching board, try Pairs with six pairs. For number deduction, choose an Easy Sudoku and use Notes. If you enjoy cards, Solitaire offers Draw 1 and Draw 3. Word Search gives you a themed list to find, including diagonal and backwards words.', 'Mahjong Solitaire and the Fifteen Puzzle suit a longer sequence of moves. For a shared device, Noughts & Crosses supports two players. Flags Quiz offers a Practice mode for learning and revisiting missed flags. These are different kinds of play, rather than promises about health or intelligence.'] },
      { title: 'Prepare for a journey or unreliable Wi-Fi', steps: ['Open ZenPlay while connected. Keep the page open until the offline-ready message appears; loading the first screen alone does not confirm readiness.', 'Open the game you want. If you add it to your home screen, launch that icon online too and allow its offline copy to finish.', 'Turn off your connection temporarily and reopen the game from the same browser or installed icon. Check that the board and controls load.', 'Restore your connection when you finish checking. Before travelling, keep the installation and site data you tested.'], paragraphs: ['A first visit needs internet access. Installation adds a convenient icon; the completed offline copy is what makes disconnected play possible. Optional online account features and purchases still need a connection.'] },
      { title: 'Will an unfinished game still be there?', paragraphs: ['Solitaire, Sudoku, Pairs, Word Search, Mahjong Solitaire and Fifteen support local resume when browser storage is available. Flags and Noughts & Crosses rounds are session-only, so finish a round before closing it.', 'Clearing site data, private browsing or removing an installation can lose local records. On iPhone and iPad, a home-screen app can have different storage from Safari. Check progress in the icon you plan to use, and keep the original installation until you are satisfied.'] },
      { title: 'Free games and optional extras', paragraphs: ['Every game and accessibility option is free. No account is needed to play, and there are no advertising interruptions. Optional profile-star purchases decorate a profile; they are not required to unlock these games or their ordinary play controls.'] },
    ], related: ['install-games-phone-computer', 'choosing-a-game', 'comfortable-play'],
  },
  {
    id: 'install-games-phone-computer', title: 'How to install ZenPlay on your phone or computer', game: 'solitaire',
    summary: 'Add free games to your iPhone, iPad, Android or computer home screen. Follow the browser steps, prepare offline play and check your saves.',
    answer: 'ZenPlay installs from your browser as a web app. Open the game you want, then use Add to Home Screen or your browser’s install option. You can also keep playing in the browser without installing anything.',
    sections: [
      { title: 'Choose the icon you want first', paragraphs: ['Open the ZenPlay games room for a collection shortcut, or open an individual game for an icon that starts there. For example, opening Solitaire before adding it gives you a direct route back to Solitaire. Use the same browser throughout the installation.', 'This is a browser installation, rather than an App Store, Google Play or Windows executable download. If the browser offers only a shortcut, that may open a normal tab. The games still work in the browser.'] },
      { title: 'iPhone and iPad', steps: ['Open ZenPlay or your chosen game in Safari.', 'Open Share and choose Add to Home Screen. Depending on Safari’s layout, Share may be inside the page menu.', 'Keep Open as Web App enabled if it is offered, then choose Add.', 'Launch the new icon online and allow offline preparation to finish.'], paragraphs: ['Safari and home-screen apps can have separate saves, preferences and sign-ins. Check the new icon before removing an older shortcut or clearing Safari data. Installing is not a guarantee that a game already open elsewhere has moved across.'] },
      { title: 'Android', steps: ['Open the game in your browser, such as Chrome.', 'Open the browser menu and look for Install app or Add to Home screen.', 'Follow the confirmation steps, then launch the new icon online.'], paragraphs: ['Wording varies by browser and device. If an installation prompt does not appear, check the browser menu or follow ZenPlay’s Install & offline play help. Some browsers cannot install several individual ZenPlay games alongside the main app. A bookmark is another convenient way back.'] },
      { title: 'Windows, Mac and other computers', paragraphs: ['In Chrome or Edge, look for an install icon in the address bar or an installation command in the browser menu. Chrome may show Install page as app under Cast, save, and share. Follow the browser’s confirmation steps. If your browser has no installation command, bookmark the game and continue in a tab.'] },
      { title: 'Check offline readiness before relying on it', paragraphs: ['Wait for ZenPlay’s offline-ready message while online. Then briefly disconnect and reopen your installed icon to test it. Installation and offline readiness are separate: a new icon alone does not establish that the game has finished saving.', 'An optional online account needs a connection for online features. Local games remain playable after offline preparation. Keep site data to preserve local records; before removing an installation, check its saves and the data controls in Settings.'] },
    ], related: ['offline-games-no-ads', 'comfortable-play'],
  },
  {
    id: 'solitaire-draw-1-vs-draw-3', title: 'Solitaire Draw 1 vs Draw 3: which should you choose?', game: 'solitaire',
    summary: 'See how Turn 1 and Turn 3 change Klondike Solitaire, with a stock example, beginner advice and the rules that stay the same.',
    answer: 'Draw 1 reveals one stock card at a time. Draw 3 reveals a packet of up to three, with only the top waste card available to play. Start with Draw 1 if you are learning; try Draw 3 when you want more stock planning.',
    sections: [
      { title: 'Turn 1 and Turn 3 mean the same choices', paragraphs: ['Some sites call these modes Turn 1 and Turn 3. ZenPlay labels them Draw 1 and Draw 3 in Game Options. Both use one standard 52-card deck, seven tableau columns and four suit foundations.', 'The goal stays the same: move every suit from Ace to King onto the foundations. On the tableau, build down in alternating colours. A black 7 can receive a red 6, and only a King can occupy an empty column. Drawing three changes access to the stock; it does not let you move any three cards you choose.'] },
      { title: 'A small stock example', example: 'Suppose a Draw 3 packet reveals 4♣, 9♥, then K♠, leaving K♠ on top of the waste. You must play K♠ before you can use 9♥ from that packet. If you can play both, 4♣ becomes accessible next.', paragraphs: ['In Draw 1, each of those cards becomes the top waste card on its own draw. In Draw 3, a useful card may sit under a card you cannot currently play. The final packet can contain fewer than three cards.'] },
      { title: 'Why Draw 1 is a useful starting point', paragraphs: ['Draw 1 makes it simpler to inspect stock choices while learning the tableau rules. You can focus on uncovering face-down cards, keeping alternating sequences and making room for Kings.', 'Draw 3 asks you to think about which waste cards you can release in order. Removing cards changes what remains for later passes. Neither setting guarantees a win, and a single difficult deal is not a useful comparison of your ability.'] },
      { title: 'A habit for either mode', steps: ['Before drawing, inspect the tableau for a move that uncovers a face-down card.', 'Look at the current waste card and check both tableau and foundation destinations.', 'When the stock is empty, select it to turn the remaining waste back over in ZenPlay.', 'If you cannot find a move, use Hint to inspect an available action or Undo to revisit a choice.'], paragraphs: ['Redeal limits and scoring differ between Solitaire apps. These instructions describe ZenPlay’s Klondike controls. The complete Solitaire guide covers setup, foundations and movement in more detail.'] },
    ], related: ['solitaire-no-more-moves', 'comfortable-play'],
  },
  {
    id: 'solitaire-no-more-moves', title: 'Stuck in Solitaire? What to check before a new deal', game: 'solitaire',
    summary: 'Check the stock, waste, hidden cards and empty columns when Klondike Solitaire seems stuck. Learn when Undo helps and why some deals end.',
    answer: 'Check the top waste card, available stock draws, tableau moves and foundations before starting again. Undo can help you explore an earlier choice. A legal move is not proof of a winning route, and some deals cannot be completed.',
    sections: [
      { title: 'Check these places in order', steps: ['Look for a tableau move that reveals a face-down card. A correctly ordered face-up sequence may move together, even if its bottom card is not an Ace.', 'Check the top waste card against every tableau column and foundation. In Draw 3, cards underneath are unavailable until the cards above them are played.', 'Draw from the stock. If the stock is empty, select it again to turn the waste back over.', 'Check whether an Ace can start a foundation or the next card of that suit can extend one.', 'Inspect empty columns. Only a King or a valid sequence starting with a King can fill one. An empty space cannot accept an arbitrary card.'] },
      { title: 'Use an empty column with a purpose', example: 'You could move a red 6 onto a black 7. If that move leaves a column empty but you have no accessible King, it may add no immediate options. If the move uncovers a face-down card, it gives you new information instead.', paragraphs: ['Before moving a King into a space, notice which column it leaves and what that exposes. When two Kings are available, the more useful choice is often the one that unlocks another card. This is a planning habit, not a promise that the chosen route wins.'] },
      { title: 'What Hint and Undo can tell you', paragraphs: ['ZenPlay’s Hint suggests an available action. It is useful for spotting a move you overlooked, but does not establish that the whole deal is solvable. Undo reverses a move or stock action so you can inspect another branch.', 'Try identifying the reason for the change: which hidden card do you want to uncover, or which waste card do you want to release? Repeating a stock cycle without changing the remaining cards may return you to the same choices.'] },
      { title: 'Can every Solitaire deal be won?', paragraphs: ['No. Klondike has hidden information, and some arrangements block the cards you need. A stalled game can come from an earlier choice, an overlooked move or the deal itself. There is no need to treat every unfinished game as a mistake.', 'If you have checked the available actions and want a fresh start, choose a new deal. If you want a gentler way to learn, try Draw 1. ZenPlay saves an unfinished Solitaire game locally when browser storage is available, so you can also leave it and come back later.'] },
    ], related: ['solitaire-draw-1-vs-draw-3', 'choosing-a-game'],
  },
  {
    id: 'mahjong-free-tiles', title: 'Why is my Mahjong tile blocked? Free tiles explained', game: 'mahjong',
    summary: 'Learn the two checks for a free tile in Mahjong Solitaire, why visible pairs may not match and how flowers and seasons work.',
    answer: 'A Mahjong Solitaire tile is free only when nothing covers it and at least one of its left or right sides is open. Both tiles in a matching pair must be free. Seeing the picture is not enough.',
    sections: [
      { title: 'Try the free-tile checks', lesson: 'mahjong-free', paragraphs: ['Untick either side neighbour to open a side. Then add a tile above: even with a clear side, the Target becomes blocked. The result uses the same free-tile rules as ZenPlay’s game.', 'A top or bottom gap is not one of the required side openings. This schematic tests whether one tile is free; you still need a second free matching tile before a pair can be removed.'] },
      { title: 'Two checks before selecting a tile', steps: ['Check above: another tile must not cover or overlap it from a higher layer.', 'Check the sides: the left or right side must be open. Both sides do not need to be open.', 'Repeat those checks for its partner. You need two free matching tiles, not just one.'], example: 'A tile with a neighbour on its left but an open right side can be free if nothing covers it. A tile open at its top and bottom is still blocked when both left and right sides are occupied.', paragraphs: ['A gap above or below a tile is not the same as an open left or right side. In a layered board, a partially visible face can also have a higher tile overlapping it. Look at the layer and the side together.'] },
      { title: 'Which tiles can match?', paragraphs: ['Suited tiles must match their exact suit and number: a three of bamboo does not match a three of circles. Winds and dragons also need identical partners.', 'Flowers and seasons are exceptions in ZenPlay: any flower can match another flower, and any season can match another season. A flower does not match a season. Use tile labels if you are still learning the designs.'] },
      { title: 'Choose a pair that opens the board', paragraphs: ['Before removing an available pair, look at what sits below it and beside it. A pair on a high layer may uncover new faces. A pair at the end of a long row may free a neighbouring tile’s side.', 'When several copies of a tile are available, removing the first two you notice can close off a later choice. Compare what each possible pair releases. You cannot remove two matching tiles stacked directly on each other while the lower one is covered.'] },
      { title: 'What if there are no matching free pairs?', paragraphs: ['Use Undo to restore an earlier pair and consider a different route, or start a new game. A hint can highlight an available pair when you have free hints remaining; it cannot turn a blocked tile into a free one. ZenPlay does not offer a shuffle button.', 'These are the rules for single-player Mahjong Solitaire on ZenPlay’s Classic Turtle board. Traditional multiplayer Mahjong and Mahjong Connect use different rules. For the board setup and controls, use the complete Mahjong Solitaire guide.'] },
    ], related: ['choosing-a-game', 'comfortable-play'],
  },
  {
    id: 'sudoku-notes-and-candidates', title: 'How to use Sudoku notes without guessing', game: 'sudoku',
    summary: 'Use pencil marks to find naked singles, hidden singles and pairs. Work through small examples and learn when to update or erase candidates.',
    answer: 'Sudoku notes, also called pencil marks or candidates, record numbers still allowed by a square’s row, column and box. A note is a possibility. Enter a number only when you can explain why it must go there.',
    sections: [
      { title: 'Make a candidate list for one square', steps: ['List the numbers missing from the square’s row.', 'Remove any numbers already present in its column.', 'Remove any numbers already present in its 3 × 3 box.', 'Record what remains as notes. If exactly one number remains, you have a naked single.'], example: 'A row is missing 2, 5 and 8. The square’s column already contains 5, and its box already contains 8. Only 2 remains for that square.', paragraphs: ['Candidates are based on the entries currently on the board. If an earlier entry is wrong, a careful-looking note list can still be wrong. An empty candidate list is a reason to check the entries and notes, not a reason to invent another number.'] },
      { title: 'A hidden single can have several notes', paragraphs: ['Now inspect one complete row, column or box. If a missing number occurs in the notes of only one square in that unit, it must go in that square, even if the square has other candidates.', 'For example, three empty squares in a row allow {2, 7}, {2, 5} and {2, 5}. Only the first square permits 7. It must be 7. This conclusion requires checking every remaining square in the row; a partial set of notes cannot prove it.'] },
      { title: 'What a naked pair lets you remove', paragraphs: ['If exactly two squares in one unit each have precisely the candidates {3, 8}, those squares reserve 3 and 8 between them. Remove 3 and 8 from every other square in that same unit.', 'The rule does not apply just because two squares both include 3 and 8. If either also allows 6, they are not a naked pair. Keep the conclusion within the shared row, column or box; it does not remove candidates elsewhere in the grid.'] },
      { title: 'Keep notes useful in ZenPlay', steps: ['Select a square and switch Notes on. Choose a number to toggle its small candidate mark.', 'Switch Notes off before entering a confirmed value.', 'After a confirmed entry, recheck notes in its row, column and box; remove candidates that no longer fit.', 'Use Erase for an unwanted entry or notes, or Undo to revisit the previous change.'], paragraphs: ['Start with one nearly complete unit rather than filling the whole grid with marks at once. If you are stuck, move to another unit and return later. Hint can fill an unsolved square, and Show mistakes is optional. For a first worked decision, try the interactive first-move lesson.'] },
    ], related: ['sudoku-first-move', 'sudoku-pointing-pairs', 'printable-sudoku-large-print', 'sudoku-mistakes-no-duplicates', 'offline-games-no-ads', 'daily-puzzle-games'],
  },
  ...followupArticles,
  ...cardGameArticles,
  ...resourceArticles,
  ...choiceAndSaveArticles,
  ...troubleshootingArticles,
  ...printableArticles,
  ...sudokuResourceArticles,
  ...nonogramArticles,
]
