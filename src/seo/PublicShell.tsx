import { LocaleLink } from '../i18n/LocaleLink'
import type { CSSProperties, MouseEvent, ReactNode } from 'react'
import { gameCatalogue, type GameSummary, type GameId } from '../app/gameCatalogue'
import { shouldHandleLinkClick, utilityRoutes, type AppNavigation } from '../app/navigation'
import { GameCard } from '../components/GameCard'
import { HomeStartingChoices } from '../components/HomeStartingChoices'
import { GameShell } from '../components/GameShell'
import { InstallHelp } from '../components/InstallHelp'
import { PlayingJourney } from '../components/PlayingJourney'
import type { GamesRoom } from '../lib/gamesRoom'
import type { GameStatistics } from '../persistence/types'
import { gameContent, gameTips } from './publicContent'
import { EditorialPage } from '../editorial/Editorial'
import { guidePath } from '../editorial/catalogue'
import { english } from '../i18n/languages'
import { PrivacyPage } from '../privacy/PrivacyPage'
import { ProfileStarPolicyPage } from '../stars/ProfileStarPolicyPage'
import { RoomScene } from '../components/RoomScene'
import { RoomIcon } from '../components/RoomIcon'
import { BrandLogo } from '../components/BrandLogo'
import { UtilityNavigation, SiteMenuLinks } from '../components/UtilityNavigation'
import { SolitaireHelp } from '../components/help/SolitaireHelp'
import { FreeCellHelp } from '../components/help/FreeCellHelp'
import { SudokuHelp } from '../components/help/SudokuHelp'
import { NonogramHelp } from '../components/help/NonogramHelp'
import { useLocale } from '../i18n/localeContext'
import { PilotShell } from '../i18n/PilotShell'

const homeGameOrder: readonly GameId[] = ['solitaire', 'freecell', 'sudoku', 'mahjong', 'pairs', 'word-search', 'fifteen', 'noughts-crosses', 'flags', 'nonograms']

export const AppFrame = ({ navigation, onNavigate, profileEntry, solitaire = false, workspace = false, solitaireTableTheme = 'classic-green', children, rewardAppearance }: { navigation?: AppNavigation; onNavigate?: (navigation: AppNavigation) => void; profileEntry?: ReactNode; solitaire?: boolean; workspace?: boolean; solitaireTableTheme?: string; children: ReactNode; rewardAppearance?: { attributes: Record<string, string>; style: CSSProperties } }) => <>
  <a href="#main-content" onClick={(event) => {
    if (!shouldHandleLinkClick(event)) return
    event.preventDefault()
    // Keep root history-state screens intact when skipping within this page.
    const main = event.currentTarget.nextElementSibling as HTMLElement | null
    main?.focus()
    main?.scrollIntoView()
  }} className="sr-only focus:not-sr-only focus:absolute focus:z-50 zen-game-button">Skip to content</a>
  <main id="main-content" tabIndex={-1} data-table-theme={solitaire?solitaireTableTheme:undefined} {...rewardAppearance?.attributes} style={rewardAppearance?.style} className={`zen-app-frame min-h-[100dvh] overflow-x-hidden p-3 md:p-6 ${workspace ? 'zen-app-frame--workspace' : ''} ${solitaire ? 'zen-app-frame--solitaire' : ''}`}>
    <div className={`zen-app-panel mx-auto min-h-[calc(100dvh-1.5rem)] max-w-7xl p-4 md:min-h-[calc(100dvh-3rem)] md:p-8 ${workspace ? 'zen-app-panel--workspace' : ''} ${solitaire ? 'zen-app-panel--solitaire' : ''}`}>
      {navigation && !workspace ? <UtilityNavigation key={JSON.stringify(navigation)} current={navigation} onNavigate={onNavigate} profileEntry={profileEntry} /> : null}
      {children}
    </div>
  </main>
</>

export const HomePage = ({ continueAvailability = {}, onSelect, room, statistics, onFavourite, onClearRecent, roomMessage, dailyEntry, personalEntry, weeklyEntry }: {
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
  const { t } = useLocale()
  const available = gameCatalogue.map(game => ({ ...game, name: t(game.name), description: t(game.description) })).filter(game => game.status === 'available').sort((a, b) => homeGameOrder.indexOf(a.id) - homeGameOrder.indexOf(b.id))
  const recent = (room?.recent ?? []).map(id => available.find(game => game.id === id)!).filter(Boolean)
  const resumable = available.filter(game => game.supportsContinue && continueAvailability[game.id]).sort((a, b) => {
    const rank = (id: GameId) => { const index = room?.recent.indexOf(id) ?? -1; return index < 0 ? 8 : index }
    return rank(a.id) - rank(b.id)
  })
  const favourites = (room?.favourites ?? []).map(id => available.find(game => game.id === id)!).filter(Boolean)
  const returning = Boolean(recent.length || resumable.length || favourites.length)
  const nextGame = resumable[0]
  const launch = (game: GameSummary) => onSelect ? (event: MouseEvent<HTMLElement>) => onSelect(game, event) : undefined
  return <div className={`zen-home zen-home--refined${returning ? ' zen-home--returning' : ''}`} data-brand-theme="classic">
    <div className="zp-home-content">
      <section className="zp-room-welcome" aria-labelledby="home-title">
        <div className="zp-room-intro"><p className="zp-eyebrow"><RoomIcon name="leaf" />{t(returning ? 'Welcome back' : 'A good place to play')}</p>
          <h1 id="home-title" data-screen-heading tabIndex={-1}>{t("Your games room.")}</h1>
          <p>{nextGame ? t('Pick up where you left off. Take your time.') : <>{t("Familiar favourites. A quieter moment.")}<br />{t('{count} free games, at your own pace.', { count: available.length })}</>}</p>
          <div className="zp-hero-actions"><LocaleLink className="zp-primary-link" href={nextGame?.target ?? '#games'} onClick={nextGame ? launch(nextGame) : undefined}><RoomIcon name="play" />{nextGame ? t('Continue {game}', { game: nextGame.name }) : t('Find your game')}</LocaleLink><LocaleLink className="zp-hero-secondary" href={nextGame ? '#games' : '/discover/'}>{t(nextGame ? 'All games' : 'Learn to play')}<RoomIcon name="arrow" /></LocaleLink></div>
          <ul className="zp-room-promises" aria-label={t("The ZenPlay experience")}><li><RoomIcon name="shield" />{t("No adverts")}</li><li><RoomIcon name="offline" />{t("Offline ready*")}</li><li><RoomIcon name="leaf" />{t("No rush")}</li></ul>
          <small className="zp-offline-note">{t("*Once saved for offline use.")} <LocaleLink href="/install/">{t("How it works")}</LocaleLink></small>
        </div>
        <RoomScene />
      </section>
      {roomMessage ? <p className="zp-room-note" role="status">{roomMessage}</p> : null}
      {resumable.length ? <section className="zp-resume" aria-labelledby="continue-heading">
        <div className="zp-section-title"><div><p className="zp-eyebrow">{t("Just as you left them")}</p><h2 id="continue-heading">{t("Continue playing")}</h2></div></div>
        <div className="zp-resume-list">{resumable.map((game, index) => <LocaleLink key={game.id} className={index === 0 ? 'zp-resume-game zp-primary-link' : 'zp-resume-game'} href={game.target} onClick={launch(game)}>
          <img src={game.identity.icons.apple} alt="" width="48" height="48" /><span>{t('Continue {game}', { game: game.name })}</span><span aria-hidden="true">→</span>
        </LocaleLink>)}</div>
      </section> : null}
      <div className="zp-home-activity">
      {dailyEntry ?? <aside className="zp-daily-entry"><div><p className="zp-eyebrow">{t("A little each day")}</p><h2>{t("The Daily Table")}</h2><p>{t("Three puzzles, at your own pace.")}</p></div><LocaleLink className="zp-daily-entry__link" href="/daily/">{t("Take a seat")}<RoomIcon name="arrow" /></LocaleLink></aside>}
      {!favourites.length && !recent.length ? <HomeStartingChoices onSelect={onSelect} /> : <div className="zp-personal-shelf">
        <section aria-labelledby="favourites-heading"><h2 id="favourites-heading">{t("Your favourites")}</h2>
          {favourites.length ? <div className="zp-shelf-links">{favourites.map(game => <LocaleLink key={game.id} href={game.target} onClick={launch(game)}><span aria-hidden="true">★</span> {game.name}{continueAvailability[game.id] ? <small> {t("· Saved")}</small> : null}</LocaleLink>)}</div>
            : <><p><RoomIcon name="star" /> {t("Star the games you love for a shortcut here.")}</p><LocaleLink className="zp-shelf-start" href="#games">{t("Choose a favourite")}<RoomIcon name="arrow" /></LocaleLink></>}
        </section>
        {recent.length ? <section aria-labelledby="recent-heading"><div className="zp-shelf-title"><h2 id="recent-heading">{t("Recently played")}</h2>{onClearRecent ? <button type="button" onClick={onClearRecent}>{t("Clear list")}</button> : null}</div>
          {recent.length ? <div className="zp-shelf-links">{recent.slice(0, 3).map(game => <LocaleLink key={game.id} href={game.target} onClick={launch(game)}>{game.name}{continueAvailability[game.id] ? <small> {t("· Saved")}</small> : null}</LocaleLink>)}</div>
            : <p>{t("Your recently opened games will appear here.")}</p>}
        </section> : null}
      </div>}
      </div>
      {weeklyEntry ?? <aside className="zp-weekly-entry zp-weekly-entry--shell"><RoomIcon name="leaf" /><div><p className="zp-eyebrow">{t("Weekly puzzle journeys")}</p><h2>{t("A little further, at your pace.")}</h2><p>{t("Four puzzles. One keepsake. No deadline.")}</p></div><LocaleLink href="/journeys/">{t("Explore")}<RoomIcon name="arrow" /></LocaleLink></aside>}
      <section id="games" className="zp-library" aria-labelledby="games-heading" tabIndex={-1}>
        <div className="zp-section-title"><div><p className="zp-eyebrow">{t("Find your next favourite")}</p><h2 id="games-heading">{t("All games")}</h2></div><span>{t("Pick one. Make yourself at home.")}</span></div>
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
      <aside className="zp-room-help" aria-label={t("Playing help")}><details><summary>{t("New to ZenPlay?")}</summary><p>{t("Each game has Help & rules. Unfinished supported games appear in Continue playing.")}</p></details><LocaleLink href="/install/">{t("Install & offline play")}<span aria-hidden="true">↗</span></LocaleLink></aside>
    </div>
    <footer className="zp-home-footer"><span className="zp-footer-signature"><BrandLogo /><span>{t("· A good place to play.")}</span></span><LocaleLink href="/privacy/" className="underline">{t("Privacy notice")}</LocaleLink><span>{t('{count} games. No adverts.', { count: available.length })}</span></footer>
  </div>
}

export const GameLoading = () => <p className="my-3 text-lg" role="status" aria-live="polite">{english.loadingGame}</p>

export const PublicGamePage = ({ gameId, onBack, onGameNavigate, onNavigate, onPreferences, installationHelp, backLabel, backHref, daily, journey, children = <GameLoading /> }: {
  gameId: GameId
  onBack?: () => void
  onGameNavigate?: (id: GameId) => void
  onNavigate?: (navigation: AppNavigation) => void
  onPreferences?: () => void
  installationHelp?: ReactNode
  children?: ReactNode
  backLabel?: string
  backHref?: string
  daily?: boolean
  journey?: boolean
}) => {
  const content = gameContent[gameId]
  const game = gameCatalogue.find(entry => entry.id === gameId)!
  return <GameShell title={content.heading} onBack={onBack} onPreferences={onPreferences} backLabel={backLabel} backHref={backHref} help={<>
      {gameId === 'solitaire' ? <SolitaireHelp /> : gameId === 'freecell' ? <FreeCellHelp /> : gameId === 'sudoku' ? <SudokuHelp /> : gameId === 'nonograms' ? <NonogramHelp /> : <>
      <h2 id="game-rules-title" className="text-xl font-semibold">How to play {content.heading}</h2>
      <p>{content.introduction}</p>
      {content.rules.map(({ heading, text }) => <section key={heading}><h3 className="font-bold">{heading}</h3><p>{text}</p></section>)}
      <section><h3 className="font-bold">Tips</h3><p>{gameTips[gameId]}</p></section>
      </>}
      <p><a href={guidePath(gameId)} className="underline">Illustrated {content.heading} guide &amp; strategy →</a></p>
      {journey ? <p>This weekly journey attempt is saved separately from the Daily Table and ordinary games. Return to its journey to resume. Every stop and past journey stays available; replay keeps the same puzzle. Editions use UTC. Play offline after ZenPlay is ready for offline use.</p> : daily ? <p>This Daily Table attempt is saved separately on this device. Return to its dated table to resume. Replay keeps the same puzzle; ordinary saved games stay untouched. Dates use UTC. Play offline after ZenPlay is ready for offline use.</p> : game.supportsContinue && gameId !== 'solitaire' ? <p>Your unfinished game is saved on this device when browser storage is available. Choose Continue {game.name} in the library to resume. Play offline after ZenPlay is ready for offline use.</p> : null}
      {daily ? null : installationHelp ?? <InstallHelp identity={game.identity} />}
      <nav aria-label="Related games" className="flex flex-wrap gap-4">
        <a href={backHref ?? '/'} onClick={onBack ? event => { if (shouldHandleLinkClick(event)) { event.preventDefault(); onBack() } } : undefined} className="underline">{journey ? 'Weekly journey' : daily ? 'Daily Table' : 'Game library'}</a>
        {content.related.map(id => <a key={id} href={gameCatalogue.find(entry => entry.id === id)!.target} className="underline" onClick={onGameNavigate ? event => {
          if (shouldHandleLinkClick(event)) { event.preventDefault(); onGameNavigate(id) }
        } : undefined}>{gameContent[id].heading}</a>)}
      </nav>
      <SiteMenuLinks current={{ screen: journey ? 'journeys' : daily ? 'daily' : 'game', gameId }} onNavigate={onNavigate} includePlay />
    </>}>
    <section className="zen-game-stage" aria-label={`${content.heading} game`}>{children}</section>
  </GameShell>
}

export const UtilityShell = ({ screen }: { screen: string }) => {
  const route = utilityRoutes.find(entry => entry.screen === screen)!
  return <section className="mx-auto max-w-2xl space-y-4">
    <h1 data-screen-heading tabIndex={-1} className="text-2xl font-semibold">{route.heading}</h1>
    <p>{route.description}</p>
    <p role="status" aria-live="polite">Loading {route.heading}…</p>
  </section>
}

export const NotFoundPage = () => <section className="space-y-4">
  <h1 data-screen-heading tabIndex={-1} className="text-2xl font-semibold">Page not found</h1>
  <p>This page is not available.</p>
  <a href="/" className="zen-game-button">Back to Games</a>
</section>

// The renderer never imports the browser application, providers or game engines.
export const PublicShell = ({ navigation }: { navigation: AppNavigation }) => {
  if (navigation.language) return <PilotShell navigation={navigation} />
  const game = gameCatalogue.find(entry => navigation.screen === 'game' && entry.id === navigation.gameId)
  return <AppFrame navigation={navigation} workspace={Boolean(game)} solitaire={game?.id === 'solitaire'}>
    {navigation.screen === 'privacy' ? <PrivacyPage /> : navigation.screen === 'star-policy' ? <ProfileStarPolicyPage /> : ['discover', 'guide', 'article'].includes(navigation.screen) ? <EditorialPage navigation={navigation} /> : navigation.screen === 'home' ? <HomePage /> : game ? <PublicGamePage gameId={game.id} />
      : utilityRoutes.some(route => route.screen === navigation.screen) ? <UtilityShell screen={navigation.screen} /> : <NotFoundPage />}
  </AppFrame>
}
