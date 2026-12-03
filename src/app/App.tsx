import { Component, lazy, Suspense, useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { registerSW } from 'virtual:pwa-register'
import { AccessibilityProvider } from './AccessibilityProvider'
import { useAccessibility } from './accessibilityContext'
import { games } from './gameRegistry'
import { AppFrame, HomePage, NotFoundPage, PublicGamePage } from '../seo/PublicShell'
import { updatePageMetadata } from '../seo/metadata'
import { SettingsPanel } from '../components/SettingsPanel'
import { GameDialog } from '../components/GameDialog'
import { ProfilePanel } from '../components/ProfilePanel'
import { LocalDataPanel } from '../components/LocalDataPanel'
import { SupportZenPlayPanel } from '../components/SupporterExperience'
import { getInstallExperience, isStandaloneMode } from '../lib/pwa'
import { appPathForNavigation, createAppHistoryState, resolveAppNavigation, shouldHandleLinkClick, type AppNavigation, type AppScreen } from './navigation'

const SolitaireScreen = lazy(() => import('../games/solitaire/ui/SolitaireScreen').then(({ SolitaireScreen }) => ({ default: SolitaireScreen })))
const SudokuScreen = lazy(() => import('../games/sudoku/ui/SudokuScreen').then(({ SudokuScreen }) => ({ default: SudokuScreen })))
const PairsScreen = lazy(() => import('../games/pairs/ui/PairsScreen').then(({ PairsScreen }) => ({ default: PairsScreen })))
const WordSearchScreen = lazy(() => import('../games/wordSearch/ui/WordSearchScreen').then(({ WordSearchScreen }) => ({ default: WordSearchScreen })))
const NoughtsCrossesScreen = lazy(() => import('../games/noughtsCrosses/ui/NoughtsCrossesScreen').then(({ NoughtsCrossesScreen }) => ({ default: NoughtsCrossesScreen })))
const FifteenScreen = lazy(() => import('../games/fifteen/ui/FifteenScreen').then(({ FifteenScreen }) => ({ default: FifteenScreen })))
const MahjongScreen = lazy(() => import('../games/mahjong/ui/MahjongScreen').then(({ MahjongScreen }) => ({ default: MahjongScreen })))
const FlagsScreen = lazy(() => import('../games/flags/ui/FlagsScreen').then(({ FlagsScreen }) => ({ default: FlagsScreen })))

class GameScreenErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  render() {
    if (!this.state.failed) return this.props.children
    return <div className="my-3 space-y-3 text-lg" role="alert">
      <p>This game could not be displayed.</p>
      <button type="button" className="zen-game-button" onClick={() => window.location.reload()}>Reload ZenPlay</button>
    </div>
  }
}

const knownGameIds = new Set(games.map((game) => game.id))

type InstallPromptEvent = Event & {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>
}

const detectStandaloneMode = () => isStandaloneMode(
  window.matchMedia('(display-mode: standalone)').matches,
  (navigator as Navigator & { standalone?: boolean }).standalone === true,
)

const detectIos = () => /iPhone|iPad|iPod/i.test(navigator.userAgent)
  || navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1

const availableGames = games.filter((game) => game.status === 'available')

const Application = () => {
  const [navigation, setNavigation] = useState<AppNavigation>(() => resolveAppNavigation(window.location.pathname, window.history.state, knownGameIds))
  const { screen, gameId } = navigation
  const previousNavigation = useRef(navigation)
  const [continueAvailability, setContinueAvailability] = useState<Record<string, boolean>>({})
  const [standalone, setStandalone] = useState(detectStandaloneMode)
  const [installed, setInstalled] = useState(false)
  const [installPrompt, setInstallPrompt] = useState<InstallPromptEvent | null>(null)
  const [installMessage, setInstallMessage] = useState('')
  const [updateReady, setUpdateReady] = useState(false)
  const [offlineReady, setOfflineReady] = useState(false)
  const [saveWarning, setSaveWarning] = useState(false)
  const [saveRecoveryWarning, setSaveRecoveryWarning] = useState(false)
  const [showGamePreferences, setShowGamePreferences] = useState(false)
  const updateServiceWorker = useRef<((reloadPage?: boolean) => Promise<void>) | null>(null)
  const { settings, effectiveSettings, setSetting, resetSettings } = useAccessibility()
  const ios = detectIos()
  const installExperience = getInstallExperience(standalone || installed, Boolean(installPrompt), ios)

  useEffect(() => {
    if (previousNavigation.current.screen === screen && previousNavigation.current.gameId === gameId) return
    previousNavigation.current = navigation
    window.requestAnimationFrame(() => {
      document.querySelector<HTMLElement>('[data-screen-heading]')?.focus()
      window.scrollTo(0, 0)
    })
  }, [gameId, navigation, screen])

  useEffect(() => {
    const restoreNavigation = (state: unknown) => {
      const next = resolveAppNavigation(window.location.pathname, state, knownGameIds)
      const url = next.screen === 'not-found' ? window.location.href
        : `${appPathForNavigation(next)}${window.location.search}${window.location.hash}`
      window.history.replaceState(createAppHistoryState(state, next), '', url)
      return next
    }
    restoreNavigation(window.history.state)
    const onPopState = (event: PopStateEvent) => {
      setNavigation(restoreNavigation(event.state))
    }
    window.addEventListener('popstate', onPopState)
    return () => window.removeEventListener('popstate', onPopState)
  }, [])

  useEffect(() => { updatePageMetadata(navigation) }, [navigation])

  const updateSolitaireSaveAvailability = useCallback((hasSave: boolean) => {
    setContinueAvailability((current) => ({ ...current, solitaire: hasSave }))
  }, [])
  const updateSudokuSaveAvailability = useCallback((hasSave: boolean) => {
    setContinueAvailability((current) => ({ ...current, sudoku: hasSave }))
  }, [])
  const updatePairsSaveAvailability = useCallback((hasSave: boolean) => {
    setContinueAvailability((current) => ({ ...current, pairs: hasSave }))
  }, [])
  const updateWordSearchSaveAvailability = useCallback((hasSave: boolean) => {
    setContinueAvailability((current) => ({ ...current, 'word-search': hasSave }))
  }, [])
  const updateFifteenSaveAvailability = useCallback((hasSave: boolean) => {
    setContinueAvailability((current) => ({ ...current, fifteen: hasSave }))
  }, [])
  const updateMahjongSaveAvailability = useCallback((hasSave: boolean) => {
    setContinueAvailability((current) => ({ ...current, mahjong: hasSave }))
  }, [])
  const reportSaveFailure = useCallback(() => setSaveWarning(true), [])
  const reportSaveRecovery = useCallback(() => setSaveRecoveryWarning(true), [])

  const selectedGame = games.find((game) => game.id === gameId)
  const navigateTo = (nextScreen: AppScreen, nextGameId: string | null = null) => {
    const next = { screen: nextScreen, gameId: nextGameId }
    if (next.screen === screen && next.gameId === gameId) return
    setShowGamePreferences(false)
    window.history.pushState(createAppHistoryState(window.history.state, next), '', appPathForNavigation(next))
    setNavigation(next)
  }
  const returnHome = () => navigateTo('home')

  useEffect(() => {
    if (screen !== 'home' && screen !== 'settings') return
    let mounted = true
    void Promise.all(games.filter((game) => game.getContinueAvailability).map(async (game) => [game.id, await game.getContinueAvailability?.() ?? 'none'] as const))
      .then((availability) => {
        if (availability.some(([, status]) => status === 'rejected')) reportSaveRecovery()
        if (mounted) setContinueAvailability(Object.fromEntries(availability.map(([id, status]) => [id, status === 'available'])))
      })
    return () => { mounted = false }
  }, [reportSaveRecovery, screen])

  useEffect(() => {
    const displayMode = window.matchMedia('(display-mode: standalone)')
    const syncStandalone = () => setStandalone(isStandaloneMode(displayMode.matches, (navigator as Navigator & { standalone?: boolean }).standalone === true))
    const onBeforeInstallPrompt = (event: Event) => {
      event.preventDefault()
      setInstallPrompt(event as InstallPromptEvent)
    }
    const onInstalled = () => {
      setInstalled(true)
      setInstallPrompt(null)
      setInstallMessage('ZenPlay is installed. You can keep playing here.')
    }
    displayMode.addEventListener('change', syncStandalone)
    window.addEventListener('beforeinstallprompt', onBeforeInstallPrompt)
    window.addEventListener('appinstalled', onInstalled)
    try {
      updateServiceWorker.current = registerSW({
        immediate: true,
        onNeedRefresh: () => setUpdateReady(true),
        onOfflineReady: () => setOfflineReady(true),
      })
    } catch {
      // The app remains usable in the browser when service-worker registration is unavailable.
    }
    return () => {
      displayMode.removeEventListener('change', syncStandalone)
      window.removeEventListener('beforeinstallprompt', onBeforeInstallPrompt)
      window.removeEventListener('appinstalled', onInstalled)
      updateServiceWorker.current = null
    }
  }, [])

  const installZenPlay = async () => {
    if (!installPrompt) return
    try {
      await installPrompt.prompt()
      const choice = await installPrompt.userChoice
      setInstallPrompt(null)
      if (choice.outcome === 'accepted') {
        setInstalled(true)
        setInstallMessage('ZenPlay is installed. You can keep playing here.')
      } else setInstallMessage('No problem. You can keep playing in this tab.')
    } catch {
      setInstallPrompt(null)
      setInstallMessage('The install prompt is unavailable right now. You can keep playing in this tab.')
    }
  }

  return (
    <AppFrame workspace={screen === 'game'} solitaire={screen === 'game' && gameId === 'solitaire'}>
        {updateReady && screen !== 'game' ? <div className="zen-pwa-notice" role="region" aria-label="ZenPlay update">
          <span role="status" aria-live="polite">A ZenPlay update is ready.</span>
          <button type="button" onClick={() => void updateServiceWorker.current?.(true)} className="zen-game-button zen-game-button--small">Update now</button>
          <button type="button" onClick={() => setUpdateReady(false)} className="zen-game-button zen-game-button--small">Later</button>
        </div> : offlineReady && screen !== 'game' ? <div className="zen-pwa-notice" role="region" aria-label="Offline availability">
          <span role="status" aria-live="polite">ZenPlay is ready to play offline.</span>
          <button type="button" onClick={() => setOfflineReady(false)} className="zen-game-button zen-game-button--small">Dismiss</button>
        </div> : null}
        {saveRecoveryWarning ? <p role="alert" className="my-3 rounded-lg border border-amber-700 p-3 text-base">
          A saved game couldn’t be restored. You can start a new game. <button type="button" className="underline" onClick={() => setSaveRecoveryWarning(false)}>Dismiss</button>
        </p> : null}
        {screen === 'not-found' ? <NotFoundPage /> : null}
        {screen === 'home' ? <HomePage continueAvailability={continueAvailability} onSelect={(game, event) => {
          if (!shouldHandleLinkClick(event)) return
          event.preventDefault()
          setSaveWarning(false)
          navigateTo('game', game.id)
        }} actions={<div className="flex flex-wrap gap-2">
                <a href="/profile/" onClick={event => { if (shouldHandleLinkClick(event)) { event.preventDefault(); navigateTo('profile') } }} className="zen-game-button">Profile</a>
                <a href="/settings/" onClick={event => { if (shouldHandleLinkClick(event)) { event.preventDefault(); navigateTo('settings') } }} className="zen-game-button">Settings</a>
                {installExperience !== 'installed' ? <a href="/install/" onClick={event => { if (shouldHandleLinkClick(event)) { event.preventDefault(); navigateTo('install') } }} className="zen-game-button">Install ZenPlay</a> : null}
              </div>} /> : null}

        {screen === 'game' && selectedGame ? (
          <PublicGamePage key={selectedGame.id} gameId={selectedGame.id} onBack={returnHome} onGameNavigate={id => navigateTo('game', id)} onPreferences={() => setShowGamePreferences(true)}>
            {saveWarning ? <p role="alert" className="my-3 rounded-lg border border-amber-700 p-3 text-base">Your progress could not be saved on this device. Keep this page open to avoid losing it. <button type="button" className="underline" onClick={() => setSaveWarning(false)}>Dismiss</button></p> : null}
            <GameScreenErrorBoundary key={selectedGame.id}>
              <Suspense fallback={<p className="my-3 text-lg" role="status" aria-live="polite">Loading game…</p>}>
                {selectedGame.id === 'solitaire' ? <SolitaireScreen settings={effectiveSettings} onBack={returnHome} onSaveAvailabilityChange={updateSolitaireSaveAvailability} onSaveFailure={reportSaveFailure} onSaveRecovery={reportSaveRecovery} onSettingChange={setSetting} /> : null}
                {selectedGame.id === 'sudoku' ? <SudokuScreen settings={effectiveSettings} onBack={returnHome} onSaveAvailabilityChange={updateSudokuSaveAvailability} onSaveFailure={reportSaveFailure} onSaveRecovery={reportSaveRecovery} /> : null}
                {selectedGame.id === 'pairs' ? <PairsScreen settings={effectiveSettings} onBack={returnHome} onSaveAvailabilityChange={updatePairsSaveAvailability} onSaveFailure={reportSaveFailure} onSaveRecovery={reportSaveRecovery} /> : null}
                {selectedGame.id === 'word-search' ? <WordSearchScreen settings={effectiveSettings} onBack={returnHome} onSaveAvailabilityChange={updateWordSearchSaveAvailability} onSaveFailure={reportSaveFailure} onSaveRecovery={reportSaveRecovery} /> : null}
                {selectedGame.id === 'noughts-crosses' ? <NoughtsCrossesScreen settings={effectiveSettings} onBack={returnHome} /> : null}
                {selectedGame.id === 'fifteen' ? <FifteenScreen settings={effectiveSettings} onBack={returnHome} onSaveAvailabilityChange={updateFifteenSaveAvailability} onSaveFailure={reportSaveFailure} onSaveRecovery={reportSaveRecovery} /> : null}
                {selectedGame.id === 'mahjong' ? <MahjongScreen settings={effectiveSettings} onSaveAvailabilityChange={updateMahjongSaveAvailability} onSaveFailure={reportSaveFailure} onSaveRecovery={reportSaveRecovery} /> : null}
                {selectedGame.id === 'flags' ? <FlagsScreen onBack={returnHome} /> : null}
              </Suspense>
            </GameScreenErrorBoundary>
            {showGamePreferences ? <GameDialog title="Accessibility preferences" onDismiss={() => setShowGamePreferences(false)} focusHeading>
              <SettingsPanel settings={settings} onChange={setSetting} embedded />
              <button type="button" className="zen-game-button" onClick={() => setShowGamePreferences(false)}>Return to game</button>
            </GameDialog> : null}
          </PublicGamePage>
        ) : null}

        {screen === 'settings' ? (
          <section className="mx-auto max-w-2xl space-y-4">
            <a href="/" onClick={event => { if (shouldHandleLinkClick(event)) { event.preventDefault(); returnHome() } }} className="zen-game-button zen-game-button--back">Back to Games</a>
            <SettingsPanel settings={settings} onChange={setSetting} />
            <LocalDataPanel
              onSavedGamesCleared={() => {
                setContinueAvailability((current) => ({
                  ...current,
                  ...Object.fromEntries(games.filter((game) => game.getContinueAvailability).map((game) => [game.id, false])),
                }))
                setSaveRecoveryWarning(false)
              }}
              onPreferencesReset={resetSettings}
            />
          </section>
        ) : null}

        {screen === 'profile' ? (
          <section className="mx-auto max-w-2xl space-y-4">
            <a href="/" onClick={event => { if (shouldHandleLinkClick(event)) { event.preventDefault(); returnHome() } }} className="zen-game-button zen-game-button--back">Back to Games</a>
            <ProfilePanel games={availableGames} onOpenSupport={() => navigateTo('support')} />
          </section>
        ) : null}

        {screen === 'support' ? (
          <SupportZenPlayPanel onBack={() => navigateTo('profile')} />
        ) : null}

        {screen === 'install' ? (
          <section className="mx-auto max-w-2xl space-y-4 text-lg" aria-labelledby="install-title">
            <a href="/" onClick={event => { if (shouldHandleLinkClick(event)) { event.preventDefault(); returnHome() } }} className="zen-game-button zen-game-button--back">Back to Games</a>
            <h1 id="install-title" data-screen-heading tabIndex={-1} className="text-2xl font-semibold">Install ZenPlay</h1>
            <p>Keep ZenPlay with your other apps and play offline after it has loaded once.</p>
            {installExperience === 'installed' ? <p role="status">ZenPlay is already installed and ready to use.</p> : null}
            {installExperience === 'prompt' ? <button type="button" onClick={() => void installZenPlay()} className="zen-game-button zen-game-button--primary">Install ZenPlay</button> : null}
            {installExperience === 'ios-manual' ? <p>In Safari, tap Share, then choose “Add to Home Screen”.</p> : null}
            {installExperience === 'browser-manual' ? <p>If your browser offers installation, look for “Install ZenPlay” in its menu. Otherwise, you can keep playing in this tab.</p> : null}
            {installMessage && installExperience !== 'installed' ? <p role="status" aria-live="polite">{installMessage}</p> : null}
          </section>
        ) : null}
    </AppFrame>
  )
}

export const App = () => <AccessibilityProvider><Application /></AccessibilityProvider>
