import type { MouseEvent } from 'react'
import type { GameSummary } from '../app/gameCatalogue'
import { GameArtwork } from './GameArtwork'

const gameTaglines: Record<string, string> = {
  solitaire: 'A familiar favourite', sudoku: 'A moment of clarity', mahjong: 'Find your next match',
  pairs: 'Little discoveries', 'word-search': 'Words worth finding', fifteen: 'Everything in its place',
  'noughts-crosses': 'One more friendly round', flags: 'A world to discover',
}

type Props = {
  game: GameSummary
  href?: string
  onSelect?: (event: MouseEvent<HTMLElement>) => void
  canContinue?: boolean
  onContinue?: (event: MouseEvent<HTMLElement>) => void
}

export const GameCard = ({ game, href, onSelect, canContinue = false, onContinue }: Props) => {
  const content = <>
    <GameArtwork id={game.id} />
    <div className="zp-game-caption"><h3>{game.id === 'mahjong' ? 'Mahjong' : game.name}</h3>
      <p>{gameTaglines[game.id]}</p><span className="zp-tile-arrow" aria-hidden="true">↗</span>
      <span className="sr-only">{game.description} Play {game.name}.</span>
    </div>
  </>
  const className = 'zen-game-card__open'
  return (
    <article className={`zen-game-card zen-game-card--${game.id.replace('-', '')}`}>
      {href ? <a href={href} onClick={onSelect} className={className}>{content}</a> : <button type="button" onClick={onSelect} className={className}>{content}</button>}
      {game.supportsContinue && canContinue ? (
        href ? <a href={href} onClick={onContinue} className="zen-game-button zen-game-button--primary">Continue {game.name}</a>
          : <button type="button" onClick={onContinue} className="zen-game-button zen-game-button--primary">Continue {game.name}</button>
      ) : null}
    </article>
  )
}
