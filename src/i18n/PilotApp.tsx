import { useCallback, useEffect, useState } from 'react'
import { AccessibilityProvider } from '../app/AccessibilityProvider'
import { useAccessibility } from '../app/accessibilityContext'
import { parseAppPath } from '../app/navigation'
import { games } from '../app/gameRegistry'
import { loadGamesRoom, saveGamesRoom, toggleFavourite, visitGame } from '../lib/gamesRoom'
import type { GameStatistics } from '../persistence/types'
import { readStatistics } from '../persistence/statistics'
import { SudokuScreen } from '../games/sudoku/ui/SudokuScreen'
import { installAudioLifecycle } from '../audio/service'
import { PilotShell } from './PilotShell'
import { useLocale } from './localeContext'

const Application = () => {
  const { t, path } = useLocale()
  const navigation = parseAppPath(window.location.pathname)!
  const { effectiveSettings } = useAccessibility()
  const [room, setRoom] = useState(loadGamesRoom)
  const [statistics, setStatistics] = useState<GameStatistics[]>()
  const [availability, setAvailability] = useState<Record<string, boolean>>({})
  const [saveFailure, setSaveFailure] = useState(false)
  const [saveRecovery, setSaveRecovery] = useState(false)
  const onSaveFailure = useCallback(() => setSaveFailure(true), [])
  const onSaveRecovery = useCallback(() => setSaveRecovery(true), [])
  const onAvailability = useCallback((available: boolean) => setAvailability(previous => ({ ...previous, sudoku: available })), [])
  useEffect(installAudioLifecycle, [])
  useEffect(() => {
    let active = true
    if (navigation.screen === 'game') saveGamesRoom(visitGame(loadGamesRoom(), 'sudoku'))
    if (navigation.screen === 'home') {
      void Promise.all(games.map(game => readStatistics(game.id))).then(value => { if (active) setStatistics(value) })
      void Promise.all(games.filter(game => game.getContinueAvailability).map(async game => [game.id, await game.getContinueAvailability!()] as const)).then(items => {
        if (active) { setAvailability(Object.fromEntries(items.map(([id, status]) => [id, status === 'available']))); if (items.some(([, status]) => status === 'rejected')) setSaveRecovery(true) }
      })
    }
    return () => { active = false }
  }, [navigation.screen])
  // Real dictionaries/documents are bundled with the preview's normal PWA build.
  useEffect(() => { void import('virtual:pwa-register').then(({ registerSW }) => registerSW({ immediate: true })) }, [])
  const changeRoom = (next: typeof room) => { saveGamesRoom(next); setRoom(next) }
  return <PilotShell navigation={navigation} room={room} statistics={statistics} availability={availability}
    onFavourite={id => changeRoom(toggleFavourite(room, id))} onClearRecent={() => changeRoom({ ...room, recent: [] })}>
    {saveFailure ? <p role="alert">{t('Your progress could not be saved on this device. Keep this page open to avoid losing it.')} <button type="button" onClick={() => setSaveFailure(false)}>{t('Dismiss')}</button></p> : null}
    {saveRecovery ? <p role="alert">{t('A saved game couldn’t be restored. You can start a new game.')} <button type="button" onClick={() => setSaveRecovery(false)}>{t('Dismiss')}</button></p> : null}
    <SudokuScreen settings={effectiveSettings} onBack={() => window.location.assign(path('/'))} onSaveAvailabilityChange={onAvailability} onSaveFailure={onSaveFailure} onSaveRecovery={onSaveRecovery} />
  </PilotShell>
}

export const PilotApp = () => <AccessibilityProvider><Application /></AccessibilityProvider>
