import { HomeStar } from '../stars/HomeStar'
import { RoomIcon } from '../components/RoomIcon'
import { PublicShowcasePage } from '../profile/PublicShowcase'
import { audio, installAudioLifecycle } from '../audio/service'
import { EditorialPage } from '../editorial/Editorial'
import { PrivacyPage } from '../privacy/PrivacyPage'
import { ProfileStarPolicyPage } from '../stars/ProfileStarPolicyPage'
import { defaultAudio } from '../audio/preferences'
import { continuity, observeAccounts, syncWhenSafe, refreshSyncedPreferences } from '../sync/browser'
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
import { AchievementFeedback } from '../components/AchievementFeedback'
import { DailyEntry } from '../components/DailyEntry'
import { JourneyEntry } from '../journeys/JourneyExtras'
import { PersonalEntry } from '../components/PersonalEntry'
import { RewardsProvider } from '../rewards/RewardsProvider'
import { useRewards } from '../rewards/context'
import { rewardAppearance } from '../rewards/artwork'
import { defaultSettings } from '../lib/settings'
import { SupportZenPlayPanel } from '../components/SupportPayments'
import { useInstallation } from '../lib/useInstallation'
import { identityForNavigation } from './routeIdentity'
import { InstallHelp } from '../components/InstallHelp'
import { GAMES_ROOM_KEY, loadGamesRoom, saveGamesRoom, toggleFavourite, visitGame, type GamesRoom } from '../lib/gamesRoom'
import type { GameId } from './gameCatalogue'
import { readStatistics } from '../persistence/statistics'
import { waitForGameWrites } from '../persistence/pendingWrites'
import type { GameStatistics } from '../persistence/types'
import { appPathForNavigation, createAppHistoryState, resolveAppNavigation, shouldHandleLinkClick, type AppNavigation, type AppScreen } from './navigation'

const DailyTable = lazy(() => import('../components/DailyTable').then(module => ({ default: module.DailyTable })))
const WeeklyJourneys = lazy(() => import('../journeys/WeeklyJourneys').then(module => ({ default: module.WeeklyJourneys })))
const PersonalCollection = lazy(() => import('../components/PersonalCollection').then(module => ({ default: module.PersonalCollection })))
const RewardCollections = lazy(() => import('../components/RewardCollections').then(module => ({ default: module.RewardCollections })))
const SolitaireScreen = lazy(() => import('../games/solitaire/ui/SolitaireScreen').then(({ SolitaireScreen }) => ({ default: SolitaireScreen })))
const FreeCellScreen = lazy(() => import('../games/freecell/FreeCellScreen').then(module => ({ default: module.FreeCellScreen })))
const NonogramsScreen = lazy(() => import('../games/nonograms/NonogramsScreen').then(module => ({ default: module.NonogramsScreen })))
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

const knownGameIds = new Set<string>(games.map((game) => game.id))

const availableGames = games.filter((game) => game.status === 'available')

const Application = () => {
  useEffect(installAudioLifecycle, [])
  useEffect(observeAccounts, [])
  useEffect(() => {
    window.addEventListener('zenplay-continuity-applied', refreshSyncedPreferences)
    return () => window.removeEventListener('zenplay-continuity-applied', refreshSyncedPreferences)
  }, [])
  const [navigation, setNavigation] = useState<AppNavigation>(() => resolveAppNavigation(window.location.pathname, window.history.state, knownGameIds, window.location.search))
  const { screen, gameId } = navigation
  const playing = screen === 'game' || screen === 'daily' && navigation.dailyGame !== undefined || screen === 'journeys' && navigation.journeyStep !== undefined
  useEffect(() => {
    continuity.setPaused(playing)
    if (playing) return
    const sync = () => { if (!document.hidden) void syncWhenSafe().catch(() => {}) }
    sync()
    const timer = window.setInterval(sync, 15000)
    window.addEventListener('online', sync)
    return () => { window.clearInterval(timer); window.removeEventListener('online', sync) }
  }, [playing])
  const previousNavigation = useRef(navigation)
  const keyboardNavigation = useRef(false)
  const [continueAvailability, setContinueAvailability] = useState<Record<string, boolean>>({})
  const [room, setRoom] = useState(loadGamesRoom)
  const [continuityRevision, setContinuityRevision] = useState(0)
  const roomRef = useRef(room)
  const [roomMessage, setRoomMessage] = useState('')
  const [statistics, setStatistics] = useState<GameStatistics[]>()
  const [updateReady, setUpdateReady] = useState(false)
  const [offlineReady, setOfflineReady] = useState(false)
  const [saveWarning, setSaveWarning] = useState(false)
  const [saveRecoveryWarning, setSaveRecoveryWarning] = useState(false)
  const [showGamePreferences, setShowGamePreferences] = useState(false)
  const updateServiceWorker = useRef<((reloadPage?: boolean) => Promise<void>) | null>(null)
  const acceptUpdate = async () => {
    const registration = await navigator.serviceWorker.getRegistration()
    const worker = registration?.waiting
    if (!worker) { await updateServiceWorker.current?.(true); return }
    // clientsClaim stays off: reload only after the user accepts and the waiting
    // worker has activated, even when Workbox emits no controlling event.
    const activated = () => { if (worker.state === 'activated') { worker.removeEventListener('statechange', activated); window.location.reload() } }
    worker.addEventListener('statechange', activated)
    if (worker.state === 'activated') activated()
    else worker.postMessage({ type: 'SKIP_WAITING' })
  }
  const { settings, effectiveSettings, setSetting, resetSettings } = useAccessibility()
  const rewardData = useRewards()
  const restoreAppearanceDefaults = () => {
    setSetting('solitaireCardBack', defaultSettings.solitaireCardBack)
    setSetting('solitaireTableTheme', defaultSettings.solitaireTableTheme)
    try { localStorage.setItem('zenplay-mahjong-appearance', JSON.stringify({ pack: 'traditional', surface: 'jade' })); window.dispatchEvent(new Event('zenplay-mahjong-appearance-change')) } catch { /* The previous free choice remains usable. */ }
  }
  const identity = identityForNavigation(navigation)
  const installation = useInstallation(identity, gameId)

  const changeRoom = useCallback((change: (current: GamesRoom) => GamesRoom) => {
    const next = change(roomRef.current)
    roomRef.current = next
    setRoom(next)
    const saved = saveGamesRoom(next)
    setRoomMessage(saved ? '' : 'Your library changes will last for this visit only. Browser storage is unavailable.')
  }, [])

  useEffect(() => {
    if (screen === 'game' && gameId && knownGameIds.has(gameId)) changeRoom(current => visitGame(current, gameId as GameId))
  }, [changeRoom, gameId, screen])

  useEffect(() => {
    const sync = (event: Event) => {
      if (!(event instanceof StorageEvent) || event.key === GAMES_ROOM_KEY || event.key === null) {
        roomRef.current = loadGamesRoom()
        setRoom(roomRef.current)
        if (!(event instanceof StorageEvent)) setContinuityRevision(value => value + 1)
      }
    }
    window.addEventListener('storage', sync)
    window.addEventListener('zenplay-continuity-applied', sync)
    return () => { window.removeEventListener('storage', sync); window.removeEventListener('zenplay-continuity-applied', sync) }
  }, [])

  useEffect(() => {
    if (screen !== 'home') return
    let active = true
    void Promise.all(games.filter(game => game.id !== 'flags').map(async game => {
      await waitForGameWrites(game.id)
      return readStatistics(game.id)
    })).then(records => { if (active) setStatistics(records) })
    return () => { active = false }
  }, [screen, continuityRevision])

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return
      keyboardNavigation.current = true
      document.querySelector('[data-route-focus]')?.removeAttribute('data-route-focus')
    }
    const onPointer = () => { keyboardNavigation.current = false }
    window.addEventListener('keydown', onKey, true)
    window.addEventListener('pointerdown', onPointer, true)
    return () => {
      window.removeEventListener('keydown', onKey, true)
      window.removeEventListener('pointerdown', onPointer, true)
    }
  }, [])

  const focusRoute = useCallback(() => {
    window.requestAnimationFrame(() => {
      const heading = document.querySelector<HTMLElement>('[data-screen-heading]')
      if (heading) {
        if (!keyboardNavigation.current) heading.dataset.routeFocus = 'pointer'
        else heading.removeAttribute('data-route-focus')
        heading.focus({ preventScroll: true })
      }
      window.scrollTo(0, 0)
    })
  }, [])

  useEffect(() => {
    if (JSON.stringify(previousNavigation.current) === JSON.stringify(navigation)) return
    previousNavigation.current = navigation
    focusRoute()
  }, [focusRoute, navigation])

  useEffect(() => {
    const restoreNavigation = (state: unknown) => {
      const next = resolveAppNavigation(window.location.pathname, state, knownGameIds, window.location.search)
      const url = next.screen === 'not-found' ? window.location.href
        : `${appPathForNavigation(next)}${next.screen === 'daily' || next.screen === 'journeys' || next.showcaseId !== undefined ? '' : window.location.search}${window.location.hash}`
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
  const updateNonogramSaveAvailability = useCallback((hasSave: boolean) => {
    setContinueAvailability(current => ({ ...current, nonograms: hasSave }))
  }, [])
  const updateFreeCellSaveAvailability = useCallback((hasSave: boolean) => {
    setContinueAvailability(current => ({ ...current, freecell: hasSave }))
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
  const navigate = (next: AppNavigation) => {
    if (appPathForNavigation(next) === appPathForNavigation(navigation)) return
    setShowGamePreferences(false)
    window.history.pushState(createAppHistoryState(window.history.state, next), '', appPathForNavigation(next))
    setNavigation(next)
  }
  const navigateTo = (screen: AppScreen, gameId: string | null = null) => navigate({ screen, gameId })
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
  }, [reportSaveRecovery, screen, continuityRevision])

  useEffect(() => {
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
      updateServiceWorker.current = null
    }
  }, [])

  return (
    <AppFrame navigation={navigation} onNavigate={navigate} profileEntry={screen === 'home' ? <HomeStar onOpen={event => { if (shouldHandleLinkClick(event)) { event.preventDefault(); navigateTo('profile') } }} /> : undefined} workspace={playing} solitaire={screen === 'game' && gameId === 'solitaire'} solitaireTableTheme={effectiveSettings.solitaireTableTheme} rewardAppearance={rewardAppearance(rewardData.record, !effectiveSettings.highContrast)}>
        <AchievementFeedback onCabinet={() => navigateTo('achievements')} onCollections={() => navigateTo('collections')} />
        {updateReady && !playing ? <div className="zen-pwa-notice" role="region" aria-label="ZenPlay update">
          <span role="status" aria-live="polite">A ZenPlay update is ready.</span>
          <button type="button" onClick={() => void acceptUpdate()} className="zen-game-button zen-game-button--small">Update now</button>
          <button type="button" onClick={() => setUpdateReady(false)} className="zen-game-button zen-game-button--small">Later</button>
        </div> : offlineReady && !playing ? <div className="zen-pwa-notice" role="region" aria-label="Offline availability">
          <span role="status" aria-live="polite">ZenPlay is ready to play offline.</span>
          <button type="button" onClick={() => setOfflineReady(false)} className="zen-game-button zen-game-button--small">Dismiss</button>
        </div> : null}
        {saveRecoveryWarning ? <p role="alert" className="my-3 rounded-lg border border-amber-700 p-3 text-base">
          A saved game couldn’t be restored. You can start a new game. <button type="button" className="underline" onClick={() => setSaveRecoveryWarning(false)}>Dismiss</button>
        </p> : null}
        {screen === 'not-found' ? <NotFoundPage /> : null}
        {screen === 'discover' || screen === 'guide' || screen === 'article' ? <EditorialPage navigation={navigation} /> : null}
        {screen === 'home' ? <HomePage continueAvailability={continueAvailability} room={room} statistics={statistics} roomMessage={roomMessage} dailyEntry={<DailyEntry onOpen={() => navigateTo('daily')} />} personalEntry={<PersonalEntry onOpen={navigateTo} />} weeklyEntry={<JourneyEntry />}
          onFavourite={id => changeRoom(current => toggleFavourite(current, id))}
          onClearRecent={() => changeRoom(current => ({ ...current, recent: [] }))} onSelect={(game, event) => {
          if (!shouldHandleLinkClick(event)) return
          event.preventDefault()
          setSaveWarning(false)
          navigateTo('game', game.id)
        }} /> : null}

        {screen === 'game' && selectedGame ? (
          <PublicGamePage key={selectedGame.id} gameId={selectedGame.id} onBack={returnHome} onNavigate={navigate} onGameNavigate={id => navigateTo('game', id)} onPreferences={() => setShowGamePreferences(true)} installationHelp={<InstallHelp identity={identity} installation={installation} />}>
            {saveWarning ? <p role="alert" className="my-3 rounded-lg border border-amber-700 p-3 text-base">Your progress could not be saved on this device. Keep this page open to avoid losing it. <button type="button" className="underline" onClick={() => setSaveWarning(false)}>Dismiss</button></p> : null}
            <GameScreenErrorBoundary key={selectedGame.id}>
              <Suspense fallback={<p className="my-3 text-lg" role="status" aria-live="polite">Loading game…</p>}>
                {selectedGame.id === 'solitaire' ? <SolitaireScreen settings={effectiveSettings} onBack={returnHome} onSaveAvailabilityChange={updateSolitaireSaveAvailability} onSaveFailure={reportSaveFailure} onSaveRecovery={reportSaveRecovery} onSettingChange={setSetting} /> : null}
                {selectedGame.id === 'freecell' ? <FreeCellScreen settings={effectiveSettings} onBack={returnHome} onSaveAvailabilityChange={updateFreeCellSaveAvailability} onSaveFailure={reportSaveFailure} onSaveRecovery={reportSaveRecovery} /> : null}
                {selectedGame.id === 'nonograms' ? <NonogramsScreen settings={effectiveSettings} onBack={returnHome} onSaveAvailabilityChange={updateNonogramSaveAvailability} onSaveFailure={reportSaveFailure} onSaveRecovery={reportSaveRecovery} /> : null}
                {selectedGame.id === 'sudoku' ? <SudokuScreen settings={effectiveSettings} onBack={returnHome} onSaveAvailabilityChange={updateSudokuSaveAvailability} onSaveFailure={reportSaveFailure} onSaveRecovery={reportSaveRecovery} /> : null}
                {selectedGame.id === 'pairs' ? <PairsScreen settings={effectiveSettings} onBack={returnHome} onSaveAvailabilityChange={updatePairsSaveAvailability} onSaveFailure={reportSaveFailure} onSaveRecovery={reportSaveRecovery} /> : null}
                {selectedGame.id === 'word-search' ? <WordSearchScreen settings={effectiveSettings} onBack={returnHome} onSaveAvailabilityChange={updateWordSearchSaveAvailability} onSaveFailure={reportSaveFailure} onSaveRecovery={reportSaveRecovery} /> : null}
                {selectedGame.id === 'noughts-crosses' ? <NoughtsCrossesScreen settings={effectiveSettings} onBack={returnHome} /> : null}
                {selectedGame.id === 'fifteen' ? <FifteenScreen settings={effectiveSettings} onBack={returnHome} onSaveAvailabilityChange={updateFifteenSaveAvailability} onSaveFailure={reportSaveFailure} onSaveRecovery={reportSaveRecovery} /> : null}
                {selectedGame.id === 'mahjong' ? <MahjongScreen settings={effectiveSettings} onSaveAvailabilityChange={updateMahjongSaveAvailability} onSaveFailure={reportSaveFailure} onSaveRecovery={reportSaveRecovery} /> : null}
                {selectedGame.id === 'flags' ? <FlagsScreen onBack={returnHome} /> : null}
              </Suspense>
            </GameScreenErrorBoundary>
            {showGamePreferences ? <GameDialog title="Accessibility preferences" onDismiss={() => setShowGamePreferences(false)} returnFocusSelector="button.zen-workspace-preferences" focusHeading>
              <SettingsPanel settings={settings} onChange={setSetting} embedded />
              <button type="button" className="zen-game-button" onClick={() => setShowGamePreferences(false)}>Return to game</button>
            </GameDialog> : null}
          </PublicGamePage>
        ) : null}

        {screen === 'daily' ? <GameScreenErrorBoundary><Suspense fallback={<p role="status">Opening the Daily Table…</p>}><DailyTable navigation={navigation} onNavigate={navigate} onReady={focusRoute} /></Suspense></GameScreenErrorBoundary> : null}
        {screen === 'journeys' ? <GameScreenErrorBoundary><Suspense fallback={<p role="status">Opening your journey…</p>}><WeeklyJourneys navigation={navigation} onNavigate={navigate} onReady={focusRoute} /></Suspense></GameScreenErrorBoundary> : null}
        {screen === 'achievements' || screen === 'journal' ? <GameScreenErrorBoundary><Suspense fallback={<p role="status">Opening your collection…</p>}><PersonalCollection key={screen} view={screen} onNavigate={navigate} onReady={focusRoute} /></Suspense></GameScreenErrorBoundary> : null}
        {screen === 'collections' ? <GameScreenErrorBoundary><Suspense fallback={<p role="status">Opening your accessories…</p>}><RewardCollections onNavigate={navigate} onReady={focusRoute} onDefaults={restoreAppearanceDefaults} /></Suspense></GameScreenErrorBoundary> : null}

        {screen === 'settings' ? (
          <section className="zp-utility-page">
            <SettingsPanel settings={settings} onChange={setSetting} dataControls={<LocalDataPanel
              onSavedGamesCleared={() => {
                setContinueAvailability((current) => ({
                  ...current,
                  ...Object.fromEntries(games.filter((game) => game.getContinueAvailability).map((game) => [game.id, false])),
                }))
                setSaveRecoveryWarning(false)
              }}
              onPreferencesReset={async () => { if (!await rewardData.clear()) return false; restoreAppearanceDefaults(); audio.update(defaultAudio); return resetSettings() }}
            />} />
          </section>
        ) : null}

        {screen === 'profile' && navigation.showcaseId !== undefined ? <PublicShowcasePage slug={navigation.showcaseId} /> : null}
        {screen === 'profile' && navigation.showcaseId === undefined ? (
          <section className="zp-utility-page zp-utility-page--profile">
            <ProfilePanel games={availableGames} onOpenSupport={() => navigateTo('support')} />
          </section>
        ) : null}

        {screen === 'support' ? (
          <SupportZenPlayPanel onBack={() => navigateTo('profile')} />
        ) : null}

        {screen === 'privacy' ? <PrivacyPage /> : null}
        {screen === 'star-policy' ? <ProfileStarPolicyPage /> : null}

        {screen === 'install' ? (
          <section className="zp-utility-page zp-install-page" aria-labelledby="install-title">
            <header className="zp-install-heading"><div><p className="zp-eyebrow">A familiar place, one tap away</p><h1 id="install-title" data-screen-heading tabIndex={-1}>Install ZenPlay</h1><p>Your favourite games. A place on your home screen.</p></div><div className="zp-install-art" aria-hidden="true"><RoomIcon name="phone" /><img src="/icons/brand-mark.svg" width="44" height="44" alt="" /></div></header>
            <InstallHelp identity={identity} installation={installation} standalone />
          </section>
        ) : null}
    </AppFrame>
  )
}

export const App = () => <AccessibilityProvider><RewardsProvider><Application /></RewardsProvider></AccessibilityProvider>
