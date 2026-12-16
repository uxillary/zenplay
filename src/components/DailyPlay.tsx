import { lazy, Suspense, useCallback, useEffect, useState } from 'react'
import type { ChallengeDefinition } from '../progression/types'
import type { AppNavigation } from '../app/navigation'
import { createChallengePort, resetChallengeSave } from '../daily/session'
import { generateDailyState } from '../daily/generation'
import { dailyDifficulty, formatDailyDate } from '../daily/catalogue'
import { sceneForWeek, trailForDefinition, weekLabel } from '../journeys/catalogue'
import { journeyHref } from '../journeys/navigation'
import { isSudokuState } from '../games/sudoku/model/persistence'
import { isPairsState } from '../games/pairs/model/persistence'
import { isWordSearchState } from '../games/wordSearch/model/persistence'
import { isFifteenState } from '../games/fifteen/model/persistence'
import { useAccessibility } from '../app/accessibilityContext'
import { PublicGamePage } from '../seo/PublicShell'
import { GameDialog } from './GameDialog'
import { SettingsPanel } from './SettingsPanel'

const Sudoku = lazy(() => import('../games/sudoku/ui/SudokuScreen').then(module => ({ default: module.SudokuScreen })))
const Pairs = lazy(() => import('../games/pairs/ui/PairsScreen').then(module => ({ default: module.PairsScreen })))
const WordSearch = lazy(() => import('../games/wordSearch/ui/WordSearchScreen').then(module => ({ default: module.WordSearchScreen })))
const Fifteen = lazy(() => import('../games/fifteen/ui/FifteenScreen').then(module => ({ default: module.FifteenScreen })))
const ignoreAvailability = () => {}
const createPort = <State,>(definition: ChallengeDefinition, validate: (value: unknown) => value is State) => createChallengePort(definition, () => {
  const state = generateDailyState(definition)
  if (!validate(state)) throw new Error('Challenge generation failed validation')
  return state
}, validate)
const sessionFor = (definition: ChallengeDefinition) => {
  switch (definition.gameId) {
    case 'sudoku': return { gameId: 'sudoku', port: createPort(definition, isSudokuState) } as const
    case 'pairs': return { gameId: 'pairs', port: createPort(definition, isPairsState) } as const
    case 'word-search': return { gameId: 'word-search', port: createPort(definition, isWordSearchState) } as const
    case 'fifteen': return { gameId: 'fifteen', port: createPort(definition, isFifteenState) } as const
    default: throw new Error('Unsupported daily game')
  }
}

export const DailyPlay = ({ definition, onBack, onNavigate }: { definition: ChallengeDefinition; onBack: () => void; onNavigate: (navigation: AppNavigation) => void }) => {
  const { settings, effectiveSettings, setSetting } = useAccessibility()
  const trail = trailForDefinition(definition) ?? 'classic'
  const journey = definition.journeyWeek ? sceneForWeek(definition.journeyWeek, trail) : null
  const backHref = journey ? journeyHref(definition.journeyWeek, undefined, trail) : `/daily/?date=${definition.calendarDate}`
  const [session] = useState(() => sessionFor(definition))
  const [ready, setReady] = useState(false)
  const [failed, setFailed] = useState(false)
  const [warning, setWarning] = useState(false)
  const [preferences, setPreferences] = useState(false)
  const [reset, setReset] = useState(false)
  const [attempt, setAttempt] = useState(0)
  const saveFailed = useCallback(() => setWarning(true), [])
  const recoveryFailed = useCallback(() => setFailed(true), [])
  useEffect(() => {
    let active = true
    void session.port.load().then(() => { if (active) setReady(true) }).catch(() => { if (active) setFailed(true) })
    return () => { active = false }
  }, [attempt, session])
  const props = { settings: effectiveSettings, onBack, onSaveAvailabilityChange: ignoreAvailability, onSaveFailure: saveFailed, onSaveRecovery: recoveryFailed }
  return <PublicGamePage gameId={definition.gameId} onBack={onBack} onNavigate={onNavigate} backLabel={journey ? 'Back to journey' : 'Back to Daily Table'} backHref={backHref} onPreferences={() => setPreferences(true)} daily journey={!!journey}>
    <aside className="zp-daily-attempt" aria-label={journey ? 'Weekly journey stop' : 'Daily challenge'}><div><span className="zp-eyebrow">{journey ? `${journey.name} · Stop ${definition.journeyStep! + 1} of 4` : 'The Daily Table'} · <time dateTime={definition.calendarDate}>{journey ? weekLabel(definition.calendarDate) : formatDailyDate(definition.calendarDate, true)}</time></span><p>{dailyDifficulty(definition)} <span>· Unlimited attempts</span></p></div><span className="zp-daily-edition">{journey ? 'Yours to finish, any time' : `Edition ${definition.calendarDate.replaceAll('-', '.')}`}</span></aside>
    {warning ? <p role="status" className="zp-daily-notice">This attempt could not be saved. Keep this page open to continue. <button type="button" onClick={() => setWarning(false)}>Dismiss</button></p> : null}
    {failed ? <div className="zp-daily-unavailable"><h2>We couldn’t open this saved attempt.</h2><p>It may use a newer version or damaged data. Your ordinary game and completion records are safe.</p><button className="zen-game-button" type="button" onClick={() => setReset(true)}>Reset this challenge save</button></div> : ready ? <Suspense fallback={<p role="status">Opening your challenge…</p>}>
      {session.gameId === 'sudoku' ? <Sudoku key={attempt} {...props} challenge={session.port} /> : session.gameId === 'pairs' ? <Pairs key={attempt} {...props} challenge={session.port} /> : session.gameId === 'word-search' ? <WordSearch key={attempt} {...props} challenge={session.port} /> : <Fifteen key={attempt} {...props} challenge={session.port} />}
    </Suspense> : <p role="status">Checking your saved attempt…</p>}
    {preferences ? <GameDialog title="Accessibility preferences" onDismiss={() => setPreferences(false)} returnFocusSelector="button.zen-workspace-preferences" focusHeading><SettingsPanel settings={settings} onChange={setSetting} embedded /><button className="zen-game-button" type="button" onClick={() => setPreferences(false)}>Return to game</button></GameDialog> : null}
    {reset ? <GameDialog alert title="Reset this challenge save?" description="Only this unfinished attempt will be removed. Completed challenges, progression and ordinary saves stay." onDismiss={() => setReset(false)}><button className="zen-game-button" type="button" onClick={() => setReset(false)}>Keep saved attempt</button><button className="zen-game-button" type="button" onClick={() => { void resetChallengeSave(definition.id).then(ok => { if (ok) { setReady(false); setFailed(false); setReset(false); setAttempt(value => value + 1) } else setWarning(true) }) }}>Reset saved attempt</button></GameDialog> : null}
  </PublicGamePage>
}
