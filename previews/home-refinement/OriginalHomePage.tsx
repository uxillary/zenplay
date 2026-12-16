import type { MouseEvent, ReactNode } from 'react'
import { gameCatalogue, type GameSummary, type GameId } from '../../src/app/gameCatalogue'
import type { GamesRoom } from '../../src/lib/gamesRoom'
import type { GameStatistics } from '../../src/persistence/types'
import { GameCard } from '../../src/components/GameCard'
import { PlayingJourney } from '../../src/components/PlayingJourney'
import { RoomScene } from '../../src/components/RoomScene'
import { RoomIcon } from '../../src/components/RoomIcon'
import { BrandLogo } from '../../src/components/BrandLogo'
const homeGameOrder: readonly GameId[] = ['solitaire','freecell','sudoku','mahjong','pairs','word-search','fifteen','noughts-crosses','flags']

export const OriginalHomePage = ({ continueAvailability = {}, onSelect, room, statistics, onFavourite, onClearRecent, roomMessage, dailyEntry, personalEntry, weeklyEntry }: {
  continueAvailability?: Record<string, boolean>
  onSelect?: (game: GameSummary, event: MouseEvent<HTMLElement>) => void
  room?: GamesRoom
  statistics?: GameStatistics[]
  onFavourite?: (id: GameId) => void
  onClearRecent?: () => void
  roomMessage?: string
  dailyEntry?: ReactNode
  personalEntry?: ReactNode
  weeklyEntry?: ReactNode
}) => {
  const available = gameCatalogue.filter(game => game.status === 'available' && homeGameOrder.includes(game.id)).sort((a, b) => homeGameOrder.indexOf(a.id) - homeGameOrder.indexOf(b.id))
  const recent = (room?.recent ?? []).map(id => available.find(game => game.id === id)!).filter(Boolean)
  const resumable = available.filter(game => game.supportsContinue && continueAvailability[game.id]).sort((a, b) => {
    const rank = (id: GameId) => { const index = room?.recent.indexOf(id) ?? -1; return index < 0 ? 8 : index }
    return rank(a.id) - rank(b.id)
  })
  const favourites = (room?.favourites ?? []).map(id => available.find(game => game.id === id)!).filter(Boolean)
  const returning = Boolean(recent.length || resumable.length || favourites.length)
  const nextGame = resumable[0]
  const launch = (game: GameSummary) => onSelect ? (event: MouseEvent<HTMLElement>) => onSelect(game, event) : undefined
  return <div className={`zen-home${returning ? ' zen-home--returning' : ''}`} data-brand-theme="classic">
    <div className="zp-home-content">
      <section className="zp-room-welcome" aria-labelledby="home-title">
        <div className="zp-room-intro"><p className="zp-eyebrow"><RoomIcon name="leaf" />{returning ? 'Welcome back' : 'A good place to play'}</p>
          <h1 id="home-title" data-screen-heading tabIndex={-1}>Your games room.</h1>
          <p>{nextGame ? 'Pick up where you left off. Take your time.' : <>Familiar favourites. A quieter moment.<br />Nine free games, at your own pace.</>}</p>
          <div className="zp-hero-actions"><a className="zp-primary-link" href={nextGame?.target ?? '#games'} onClick={nextGame ? launch(nextGame) : undefined}><RoomIcon name="play" />{nextGame ? `Continue ${nextGame.name}` : 'Find your game'}</a><a className="zp-hero-secondary" href={nextGame ? '#games' : '/discover/'}>{nextGame ? 'All games' : 'Learn to play'}<RoomIcon name="arrow" /></a></div>
          <ul className="zp-room-promises" aria-label="The ZenPlay experience"><li><RoomIcon name="shield" />No adverts</li><li><RoomIcon name="offline" />Offline ready*</li><li><RoomIcon name="leaf" />No rush</li></ul>
          <small className="zp-offline-note">*Once saved for offline use. <a href="/install/">How it works</a></small>
        </div>
        <RoomScene />
      </section>
      {roomMessage ? <p className="zp-room-note" role="status">{roomMessage}</p> : null}
      {resumable.length ? <section className="zp-resume" aria-labelledby="continue-heading">
        <div className="zp-section-title"><div><p className="zp-eyebrow">Just as you left them</p><h2 id="continue-heading">Continue playing</h2></div></div>
        <div className="zp-resume-list">{resumable.map((game, index) => <a key={game.id} className={index === 0 ? 'zp-resume-game zp-primary-link' : 'zp-resume-game'} href={game.target} onClick={launch(game)}>
          <img src={game.identity.icons.apple} alt="" width="48" height="48" /><span>Continue {game.name}</span><span aria-hidden="true">→</span>
        </a>)}</div>
      </section> : null}
      <div className="zp-home-activity">
      {dailyEntry ?? <aside className="zp-daily-entry"><div><p className="zp-eyebrow">A little each day</p><h2>The Daily Table</h2><p>Three puzzles, at your own pace.</p></div><a className="zp-daily-entry__link" href="/daily/">Take a seat <RoomIcon name="arrow" /></a></aside>}
      <div className={`zp-personal-shelf${!favourites.length && !recent.length ? ' zp-personal-shelf--empty' : ''}`}>
        <section aria-labelledby="favourites-heading"><h2 id="favourites-heading">Your favourites</h2>
          {favourites.length ? <div className="zp-shelf-links">{favourites.map(game => <a key={game.id} href={game.target} onClick={launch(game)}><span aria-hidden="true">★</span> {game.name}{continueAvailability[game.id] ? <small> · Saved</small> : null}</a>)}</div>
            : <><p><RoomIcon name="star" /> Star the games you love for a shortcut here.</p><a className="zp-shelf-start" href="#games">Choose a favourite <RoomIcon name="arrow" /></a></>}
        </section>
        {recent.length ? <section aria-labelledby="recent-heading"><div className="zp-shelf-title"><h2 id="recent-heading">Recently played</h2>{onClearRecent ? <button type="button" onClick={onClearRecent}>Clear list</button> : null}</div>
          {recent.length ? <div className="zp-shelf-links">{recent.slice(0, 3).map(game => <a key={game.id} href={game.target} onClick={launch(game)}>{game.name}{continueAvailability[game.id] ? <small> · Saved</small> : null}</a>)}</div>
            : <p>Your recently opened games will appear here.</p>}
        </section> : null}
      </div>
      </div>
      {weeklyEntry ?? <aside className="zp-weekly-entry zp-weekly-entry--shell"><RoomIcon name="leaf" /><div><p className="zp-eyebrow">Weekly puzzle journeys</p><h2>A little further, at your pace.</h2><p>Four puzzles. One keepsake. No deadline.</p></div><a href="/journeys/">Explore <RoomIcon name="arrow" /></a></aside>}
      <section id="games" className="zp-library" aria-labelledby="games-heading" tabIndex={-1}>
        <div className="zp-section-title"><div><p className="zp-eyebrow">Find your next favourite</p><h2 id="games-heading">All games</h2></div><span>Pick one. Make yourself at home.</span></div>
        <div className="zen-game-library">
    {available.map((game) => <GameCard key={game.id} game={game}
      href={game.target}
      canContinue={continueAvailability[game.id] ?? false}
      onSelect={onSelect ? (event) => onSelect(game, event) : undefined}
      onContinue={onSelect ? (event) => onSelect(game, event) : undefined}
      favourite={room?.favourites.includes(game.id)}
      onFavourite={onFavourite ? () => onFavourite(game.id) : undefined}
    />)}
        </div>
      </section>
      <PlayingJourney statistics={statistics}>{personalEntry}</PlayingJourney>
      <aside className="zp-room-help" aria-label="Playing help"><details><summary>New to ZenPlay?</summary><p>Each game has Help &amp; rules. Unfinished supported games appear in Continue playing.</p></details><a href="/install/">Install &amp; offline play <span aria-hidden="true">↗</span></a></aside>
    </div>
    <footer className="zp-home-footer"><span className="zp-footer-signature"><BrandLogo /><span>· A good place to play.</span></span><a href="/privacy/" className="underline">Privacy notice</a><span>Nine games. No adverts.</span></footer>
  </div>
}

