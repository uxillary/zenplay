import type { MouseEvent } from 'react'
import { gameCatalogue, type GameSummary } from '../app/gameCatalogue'
import { GameArtwork } from './GameArtwork'

const starterGames = ['solitaire', 'sudoku', 'pairs'] as const

export const HomeStartingChoices = ({ onSelect }: {
  onSelect?: (game: GameSummary, event: MouseEvent<HTMLElement>) => void
}) => <section className="zp-home-starting-choices" aria-labelledby="home-start-heading">
  <div><p className="zp-eyebrow">A familiar place to begin</p><h2 id="home-start-heading">What takes your fancy?</h2></div>
  <div className="zp-home-start-grid">{starterGames.map(id => {
    const game = gameCatalogue.find(game => game.id === id)!
    return <a key={id} href={game.target} onClick={onSelect ? event => onSelect(game, event) : undefined}>
      <span className="zp-home-starter-art" aria-hidden="true"><GameArtwork id={id} /></span>
      <strong>{game.name}</strong><small>{id === 'solitaire' ? 'A hand of cards' : id === 'sudoku' ? 'A little logic' : 'A memory game'}</small>
    </a>
  })}</div>
</section>
