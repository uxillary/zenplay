import type { MouseEvent, ReactNode } from 'react'
import { gameCatalogue, type GameSummary, type GameId } from '../app/gameCatalogue'
import { shouldHandleLinkClick, utilityRoutes, type AppNavigation } from '../app/navigation'
import { GameCard } from '../components/GameCard'
import { GameShell } from '../components/GameShell'
import { InstallHelp } from '../components/InstallHelp'
import { CardFan } from '../components/GameArtwork'
import { gameContent, gameTips } from './publicContent'

const homeGameOrder: readonly GameId[] = ['solitaire', 'sudoku', 'mahjong', 'pairs', 'word-search', 'fifteen', 'noughts-crosses', 'flags']

export const AppFrame = ({ solitaire = false, workspace = false, solitaireTableTheme = 'classic-green', children }: { solitaire?: boolean; workspace?: boolean; solitaireTableTheme?: string; children: ReactNode }) => <>
  <a href="#main-content" onClick={(event) => {
    if (!shouldHandleLinkClick(event)) return
    event.preventDefault()
    // Keep root history-state screens intact when skipping within this page.
    const main = event.currentTarget.nextElementSibling as HTMLElement | null
    main?.focus()
    main?.scrollIntoView()
  }} className="sr-only focus:not-sr-only focus:absolute focus:z-50 zen-game-button">Skip to content</a>
  <main id="main-content" tabIndex={-1} data-table-theme={solitaire?solitaireTableTheme:undefined} className={`zen-app-frame min-h-[100dvh] overflow-x-hidden p-3 md:p-6 ${workspace ? 'zen-app-frame--workspace' : ''} ${solitaire ? 'zen-app-frame--solitaire' : ''}`}>
    <div className={`zen-app-panel mx-auto min-h-[calc(100dvh-1.5rem)] max-w-7xl p-4 md:min-h-[calc(100dvh-3rem)] md:p-8 ${workspace ? 'zen-app-panel--workspace' : ''} ${solitaire ? 'zen-app-panel--solitaire' : ''}`}>
      {children}
    </div>
  </main>
</>

export const HomePage = ({ actions, continueAvailability = {}, onSelect }: {
  actions?: ReactNode
  continueAvailability?: Record<string, boolean>
  onSelect?: (game: GameSummary, event: MouseEvent<HTMLElement>) => void
}) => {
  const available = gameCatalogue.filter(game => game.status === 'available').sort((a, b) => homeGameOrder.indexOf(a.id) - homeGameOrder.indexOf(b.id))
  const resume = available.find(game => game.supportsContinue && continueAvailability[game.id])
  const featured = resume ?? available[0]
  return <div className="zen-home" data-brand-theme="classic">
    <header className="zp-home-header">
      <a href="/" className="zp-brand" aria-label="ZenPlay home"><span aria-hidden="true">♠</span>ZenPlay</a>
      <a className="zp-nav-games" href="#games">Games</a>
      {actions ?? <nav aria-label="ZenPlay options" className="zp-home-options">{utilityRoutes.filter(route => route.screen !== 'support').map(route => <a key={route.path} href={route.path}>{route.heading}</a>)}</nav>}
    </header>
    <div className="zp-home-content">
      <section className="zp-home-hero" aria-labelledby="home-title">
        <div className="zp-hero-copy">
          <p className="zp-eyebrow">The pleasure of a familiar game</p>
          <h1 id="home-title" data-screen-heading tabIndex={-1}>A little time.<br />A lovely game.</h1>
          <p className="zp-home-intro">Settle in with the classics you love.<br className="zp-desktop-break" /> Always ad-free. Always at your pace.</p>
          <div className="zp-hero-actions">
            <a className="zp-primary-link" href={featured.target} onClick={onSelect ? event => onSelect(featured, event) : undefined}>{resume ? `Continue ${resume.name}` : 'Play Solitaire'}<span aria-hidden="true"> →</span></a>
            <p>{resume ? 'Your game is just as you left it.' : 'No sign-up. Just a good moment.'}</p>
          </div>
          <a className="zp-browse-link" href="#games">Find your favourite <span aria-hidden="true">↓</span></a>
        </div>
        <div className="zp-hero-art"><CardFan /></div>
      </section>
      <section id="games" className="zp-library" aria-labelledby="games-heading" tabIndex={-1}>
        <div className="zp-section-title"><div><p className="zp-eyebrow">Eight timeless classics</p><h2 id="games-heading">The games room</h2></div><span>Pick up &amp; play</span></div>
        <div className="zen-game-library">
    {available.map((game) => <GameCard key={game.id} game={game}
      href={game.target}
      canContinue={continueAvailability[game.id] ?? false}
      onSelect={onSelect ? (event) => onSelect(game, event) : undefined}
      onContinue={onSelect ? (event) => onSelect(game, event) : undefined}
    />)}
        </div>
      </section>
      <aside className="zp-home-invitation"><span aria-hidden="true">♧</span><div><h2>A little play. A little peace.</h2><p>No adverts, no rush, no account needed. Make yourself at home.</p></div><a href="/install/">Enjoy ZenPlay offline <span aria-hidden="true">↗</span></a></aside>
    </div>
    <footer className="zp-home-footer"><span>♠ ZenPlay · A good place to play.</span><span>Games save on this device. Play offline once your browser’s copy is ready.</span></footer>
  </div>
}

export const GameLoading = () => <p className="my-3 text-lg" role="status" aria-live="polite">Loading game…</p>

export const PublicGamePage = ({ gameId, onBack, onGameNavigate, onPreferences, installationHelp, children = <GameLoading /> }: {
  gameId: GameId
  onBack?: () => void
  onGameNavigate?: (id: GameId) => void
  onPreferences?: () => void
  installationHelp?: ReactNode
  children?: ReactNode
}) => {
  const content = gameContent[gameId]
  const game = gameCatalogue.find(entry => entry.id === gameId)!
  return <GameShell title={content.heading} onBack={onBack} onPreferences={onPreferences} help={<>
      <h2 id="game-rules-title" className="text-xl font-semibold">How to play {content.heading}</h2>
      <p>{content.introduction}</p>
      {content.rules.map(({ heading, text }) => <section key={heading}><h3 className="font-bold">{heading}</h3><p>{text}</p></section>)}
      <section><h3 className="font-bold">Tips</h3><p>{gameTips[gameId]}</p></section>
      {game.supportsContinue && gameId !== 'solitaire' ? <p>Your unfinished game is saved on this device when browser storage is available. Choose Continue {game.name} in the library to resume. Play offline after ZenPlay is ready for offline use.</p> : null}
      {installationHelp ?? <InstallHelp identity={game.identity} />}
      <nav aria-label="Related games" className="flex flex-wrap gap-4">
        <a href="/" onClick={onBack ? event => { if (shouldHandleLinkClick(event)) { event.preventDefault(); onBack() } } : undefined} className="underline">Game library</a>
        {content.related.map(id => <a key={id} href={gameCatalogue.find(entry => entry.id === id)!.target} className="underline" onClick={onGameNavigate ? event => {
          if (shouldHandleLinkClick(event)) { event.preventDefault(); onGameNavigate(id) }
        } : undefined}>{gameContent[id].heading}</a>)}
      </nav>
    </>}>
    <section className="zen-game-stage" aria-label={`${content.heading} game`}>{children}</section>
  </GameShell>
}

export const UtilityShell = ({ screen }: { screen: string }) => {
  const route = utilityRoutes.find(entry => entry.screen === screen)!
  return <section className="mx-auto max-w-2xl space-y-4">
    <a href="/" className="zen-game-button zen-game-button--back">Back to Games</a>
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
  const game = gameCatalogue.find(entry => navigation.screen === 'game' && entry.id === navigation.gameId)
  return <AppFrame workspace={Boolean(game)} solitaire={game?.id === 'solitaire'}>
    {navigation.screen === 'home' ? <HomePage /> : game ? <PublicGamePage gameId={game.id} />
      : utilityRoutes.some(route => route.screen === navigation.screen) ? <UtilityShell screen={navigation.screen} /> : <NotFoundPage />}
  </AppFrame>
}
