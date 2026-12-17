import { LocaleLink } from '../i18n/LocaleLink'
import { useLocale } from '../i18n/localeContext'
import type { MouseEvent } from 'react'
import type { GameSummary } from '../app/gameCatalogue'
import { GameArtwork } from './GameArtwork'
import { RoomIcon } from './RoomIcon'

type Props = {
  game: GameSummary
  href?: string
  onSelect?: (event: MouseEvent<HTMLElement>) => void
  canContinue?: boolean
  onContinue?: (event: MouseEvent<HTMLElement>) => void
  favourite?: boolean
  onFavourite?: () => void
}

export const GameCard = ({ game, href, onSelect, canContinue = false, onContinue, favourite = false, onFavourite }: Props) => {
  const { t } = useLocale()
  const content = <>
    <GameArtwork id={game.id} />
    <div className="zp-game-caption"><h3>{t(game.id === 'mahjong' ? 'Mahjong' : game.name)}</h3>
      <span className="zp-tile-arrow" aria-hidden="true">↗</span>
      <span className="zp-tile-action">{t(canContinue ? 'Saved game' : 'Play')} <RoomIcon name="arrow" /></span>
      <span className="sr-only">{t(game.description)}</span>
    </div>
  </>
  const className = 'zen-game-card__open'
  return (
    <article className={`zen-game-card zen-game-card--${game.id.replace('-', '')}`}>
      {onFavourite ? <button type="button" className="zp-favourite" aria-label={t('Favourite {game}', { game: t(game.name) })} aria-pressed={favourite} onClick={onFavourite}><RoomIcon name="star" /></button> : null}
      {href ? <LocaleLink href={href} onClick={onSelect} className={className}>{content}</LocaleLink> : <button type="button" onClick={onSelect} className={className}>{content}</button>}
      {game.supportsContinue && canContinue ? (
        href ? <LocaleLink href={href} onClick={onContinue} className="zen-game-button zen-game-button--primary">{t('Continue {game}', { game: t(game.name) })}</LocaleLink>
          : <button type="button" onClick={onContinue} className="zen-game-button zen-game-button--primary">{t('Continue {game}', { game: t(game.name) })}</button>
      ) : null}
    </article>
  )
}
