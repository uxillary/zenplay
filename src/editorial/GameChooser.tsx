import { useState } from 'react'
import { gameCatalogue, type GameId } from '../app/gameCatalogue'
import { guidePath } from './catalogue'
import './gameChooser.css'

type Kind = 'all' | 'cards' | 'logic' | 'matching' | 'words' | 'geography' | 'shared'
const kinds: { id: Kind; title: string; icon?: GameId }[] = [
  { id: 'all', title: 'All games' },
  { id: 'cards', title: 'Cards', icon: 'solitaire' },
  { id: 'logic', title: 'Logic & planning', icon: 'sudoku' },
  { id: 'matching', title: 'Matching', icon: 'pairs' },
  { id: 'words', title: 'Words', icon: 'word-search' },
  { id: 'geography', title: 'Geography', icon: 'flags' },
  { id: 'shared', title: 'Two players', icon: 'noughts-crosses' },
]
const choices: { id: GameId; kinds: Kind[]; title: string; text: string }[] = [
  { id: 'pairs', kinds: ['matching'], title: 'Remember a place', text: 'Pairs turns hidden positions into remembered matches. A small board gives you fewer locations to hold at once.' },
  { id: 'mahjong', kinds: ['matching'], title: 'Open a path', text: 'Mahjong Solitaire shows you the faces, but layers and blocked sides decide what you can remove.' },
  { id: 'sudoku', kinds: ['logic'], title: 'Explain a decision', text: 'Sudoku uses elimination. A move is satisfying when you can say why the number must go there.' },
  { id: 'solitaire', kinds: ['cards'], title: 'Explore a sequence', text: 'Klondike mixes visible planning with hidden cards. Draw 1 and Draw 3 change how the stock becomes available.' },
  { id: 'word-search', kinds: ['words'], title: 'Follow a pattern', text: 'Word Search asks you to scan a letter field and keep a direction. Existing puzzles use English vocabulary.' },
  { id: 'fifteen', kinds: ['logic'], title: 'Move through space', text: 'Fifteen turns a gap into a route for arranging numbered tiles. You work with one shared empty square.' },
  { id: 'noughts-crosses', kinds: ['shared'], title: 'Share a short round', text: 'Two players can share one device. Noughts & Crosses is also called Tic-Tac-Toe.' },
  { id: 'flags', kinds: ['geography'], title: 'Notice a detail', text: 'Flags Practice lets you compare designs and revisit missed answers. Begin with a region you want to learn.' },
  { id: 'nonograms', kinds: ['logic'], title: 'Reveal a hidden picture', text: 'Nonograms turns row and column clues into little pixel pictures. Start with a small five-square grid.' },
  { id: 'freecell', kinds: ['cards', 'logic'], title: 'Plan with every card in view', text: 'FreeCell shows the whole deck. Empty cells and columns give you temporary space for releasing the next card.' },
]

export const GameChooser = () => {
  const [kind, setKind] = useState<Kind>('all')
  const [resume, setResume] = useState(false)
  const matches = choices.filter(choice => (kind === 'all' || choice.kinds.includes(kind)) && (!resume || gameCatalogue.find(game => game.id === choice.id)!.supportsContinue))
  return <div className="zp-game-chooser">
    <p>Choose a kind of play, or browse every game below. These filters stay in this page and do not change your settings.</p>
    <div className="zp-chooser-types" role="group" aria-label="Choose a game type">{kinds.map(option => <button type="button" className="zen-game-button" key={option.id} aria-pressed={kind === option.id} data-game-kind={option.id} onClick={() => setKind(option.id)}>{option.icon ? <img src={gameCatalogue.find(game => game.id === option.icon)!.identity.icons.apple} alt="" width="28" height="28" /> : null}{option.title}</button>)}</div>
    <label className="zp-chooser-resume"><input type="checkbox" checked={resume} onChange={event => setResume(event.target.checked)} />Only games with local resume</label>
    <p className="zp-chooser-status" role="status" aria-live="polite">{matches.length} {matches.length === 1 ? 'game matches' : 'games match'}. Local resume depends on browser storage being available.</p>
    {kind !== 'all' || resume ? <button type="button" className="zen-game-button" onClick={() => { setKind('all'); setResume(false) }}>Reset choices</button> : null}
    {!matches.length ? <p>No game matches both choices. Try another type or turn off the local-resume filter.</p> : null}
    <div className="zp-game-comparison">{matches.map(choice => {
      const game = gameCatalogue.find(game => game.id === choice.id)!
      return <section key={choice.id} data-chooser-game={choice.id}><img src={game.identity.icons.apple} width="64" height="64" alt="" /><div><h3>{choice.title}</h3><p>{choice.text}</p><div className="zp-chooser-links"><a href={game.target}>Play {game.name} →</a><a href={guidePath(game.id)}>{game.name} guide →</a></div></div></section>
    })}</div>
  </div>
}
