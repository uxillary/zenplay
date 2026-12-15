// One original source for the visible/printed reference. No playing-card renderer.
export const solitaireQuickRules = [
  { heading: 'Set up', text: 'Use 52 cards, no jokers. Deal seven columns with 1–7 cards; only the last card in each is face up. The 24 remaining cards form the stock. Leave four foundation spaces.' },
  { heading: 'Win', text: 'Move all cards to the four foundations. Each foundation holds one suit in order: Ace, 2, 3 … Jack, Queen, King.' },
  { heading: 'Tableau', text: 'Build down, alternating red and black. A red 6 goes on a black 7. A correctly ordered face-up run can move together. Turn up a face-down card when it becomes exposed.' },
  { heading: 'Empty column', text: 'Only a King, or a correctly ordered run beginning with a King, can start an empty tableau column.' },
  { heading: 'Stock and waste', text: 'Draw one card or a packet of up to three. Only the top waste card is playable. In ZenPlay, select the empty stock to turn the remaining waste back over.' },
  { heading: 'Before a move', text: 'Look for a hidden card you can uncover. Check the top waste card and the foundations. Legal moves do not guarantee a win. For a physical deck, agree redeals and scoring first.' },
] as const
