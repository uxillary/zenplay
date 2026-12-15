import { audio } from '../../../audio/service'
import { useCompletionSound } from '../../../audio/useCompletionSound'
import type { ChallengePort } from '../../../daily/session'
import { recordSessionStarted, recordSessionCompleted } from '../../../progression/service'
import { trackGameWrites } from '../../../persistence/pendingWrites'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { AppSettings } from '../../../lib/settings'
import { createSessionId, deleteActiveSave, saveActiveGame } from '../../../persistence/gameSave'
import { readStatistics, recordGameCompleted, recordGameStarted } from '../../../persistence/statistics'
import type { GameStatistics } from '../../../persistence/types'
import { GameDialog } from '../../../components/GameDialog'
import { GameHelpExtras } from '../../../components/GameHelpExtras'
import { useGameHelp } from '../../../components/gameHelpContext'
import { GameToolbar } from '../../../components/GameToolbar'
import { GameIcon } from '../../../components/GameIcon'
import { createShuffledFifteenState, isFifteenSolved, moveFifteenTile } from '../model/engine'
import { restoreFifteenState, serializeFifteenState } from '../model/persistence'
import type { FifteenState } from '../model/types'
import { loadFifteenSave } from '../save'
import { formatFifteenStartedCount } from './statisticsCopy'

type Props = { challenge?: ChallengePort<FifteenState>; settings: AppSettings; onBack: () => void; onSaveAvailabilityChange: (hasSave: boolean) => void; onSaveFailure: () => void; onSaveRecovery: () => void }

export const FifteenScreen = ({ settings, onBack, onSaveAvailabilityChange, onSaveFailure, onSaveRecovery, challenge }: Props) => {
  const [state, setState] = useState<FifteenState>(() => challenge?.initial() ?? createShuffledFifteenState())
  const [ready, setReady] = useState(false)
  const [showNewPuzzle, setShowNewPuzzle] = useState(false)
  const { isOpen: showRules } = useGameHelp()
  const [showCompletion, setShowCompletion] = useState(false)
  const [statistics, setStatistics] = useState<GameStatistics | null>(null)
  const [announcement, setAnnouncement] = useState('Slide a tile into the empty space.')
  const boardRef = useRef<HTMLDivElement>(null)
  const focusFrame = useRef<number | null>(null)
  const pendingFocusTile = useRef<number | null>(null)
  const previousPositions = useRef<Map<string, DOMRect>>(new Map())
  const session = useRef<{ sessionId: string; createdAt: string } | null>(null)
  const persistenceQueue = useRef<Promise<void>>(Promise.resolve())
  const completedSession = useRef<string | null>(null)
  const complete = isFifteenSolved(state)
  useCompletionSound(complete, ready)
  const hasProgress = state.moves > 0 && !complete

  useEffect(() => {
    let mounted = true
    void (async () => {
      const result = await (challenge ? challenge.load() : loadFifteenSave())
      if (result.status === 'rejected') onSaveRecovery()
      const save = result.status === 'loaded' ? result.save : null
      if (!mounted) return
      const restored = save ? restoreFifteenState(save.state) : null
      if (save && !restored) { await (challenge ? challenge.remove() : deleteActiveSave('fifteen')); onSaveRecovery() }
      if (save && restored) {
        session.current = { sessionId: save.sessionId, createdAt: save.createdAt }
        setState(restored)
        if (isFifteenSolved(restored)) setShowCompletion(true)
      } else {
        session.current = { sessionId: createSessionId(), createdAt: new Date().toISOString() }
        if (!challenge) await recordGameStarted('fifteen', undefined, session.current!.sessionId)
        await (challenge ? challenge.start(session.current!.sessionId, {}) : recordSessionStarted('fifteen', session.current!.sessionId, {}))
      }
      if (mounted) setReady(true)
    })()
    return () => { mounted = false }
  }, [challenge, onSaveRecovery])

  useEffect(() => {
    if (!ready || !session.current) return
    const snapshot = serializeFifteenState(state)
    const currentSession = session.current
    persistenceQueue.current = persistenceQueue.current.then(async () => {
      if (isFifteenSolved(snapshot)) {
        const progressionRecorded = await (challenge ? challenge.complete(currentSession.sessionId, { gameId: 'fifteen', outcome: 'solved', moves: snapshot.moves }) : recordSessionCompleted(currentSession.sessionId, { gameId: 'fifteen', outcome: 'solved', moves: snapshot.moves }))
        if (!progressionRecorded) await (challenge ? challenge.save(snapshot, currentSession) : saveActiveGame('fifteen', snapshot, currentSession))
        if (completedSession.current !== currentSession.sessionId) {
          completedSession.current = currentSession.sessionId
          const recorded = challenge ? true : await recordGameCompleted('fifteen', currentSession.sessionId, snapshot.moves)
          if (recorded && progressionRecorded) await (challenge ? challenge.remove() : deleteActiveSave('fifteen'))
          onSaveAvailabilityChange(false)
        }
        return
      }
      if (await (challenge ? challenge.save(snapshot, currentSession) : saveActiveGame('fifteen', snapshot, currentSession))) onSaveAvailabilityChange(true)
      else onSaveFailure()
    })
    if (challenge) challenge.track(persistenceQueue.current)
    else trackGameWrites('fifteen', persistenceQueue.current)
  }, [challenge, onSaveAvailabilityChange, onSaveFailure, ready, state])

  useEffect(() => {
    if (showRules) void readStatistics('fifteen').then(setStatistics)
  }, [showRules])

  useEffect(() => {
    if (focusFrame.current !== null) window.cancelAnimationFrame(focusFrame.current)
    const tile = pendingFocusTile.current
    pendingFocusTile.current = null
    if (tile === null) return
    focusFrame.current = window.requestAnimationFrame(() => {
      boardRef.current?.querySelector<HTMLButtonElement>(`[data-tile="${tile}"]`)?.focus()
      focusFrame.current = null
    })
  }, [state])

  useEffect(() => () => {
    if (focusFrame.current !== null) window.cancelAnimationFrame(focusFrame.current)
  }, [])

  useLayoutEffect(() => {
    const positions = previousPositions.current
    previousPositions.current = new Map()
    if (settings.reducedMotion || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const animations: Animation[] = []
    boardRef.current?.querySelectorAll<HTMLButtonElement>('[data-tile]').forEach((tile) => {
      const before = positions.get(tile.dataset.tile ?? '')
      if (!before || !tile.dataset.tile) return
      const after = tile.getBoundingClientRect()
      if (before.x === after.x && before.y === after.y) return
      animations.push(tile.animate([{ transform: `translate(${before.x - after.x}px, ${before.y - after.y}px)` }, { transform: 'translate(0, 0)' }], { duration: 160, easing: 'ease-out' }))
    })
    return () => animations.forEach(animation => animation.cancel())
  }, [state, settings.reducedMotion])

  const startNewPuzzle = () => {
    const nextSession = { sessionId: createSessionId(), createdAt: new Date().toISOString() }
    session.current = nextSession
    completedSession.current = null
    const next = challenge?.initial() ?? createShuffledFifteenState()
    setState(next)
    setShowNewPuzzle(false)
    setShowCompletion(false)
    setAnnouncement('New solvable puzzle. Slide a tile into the empty space.')
    persistenceQueue.current = persistenceQueue.current.then(async () => {
      if (!challenge) await recordGameStarted('fifteen', undefined, nextSession.sessionId)
      await (challenge ? challenge.start(nextSession.sessionId, {}) : recordSessionStarted('fifteen', nextSession.sessionId, {}))
    })
  }

  const moveTile = (index: number) => {
    if (!ready || complete || showNewPuzzle || showRules) return
    const next = moveFifteenTile(state, index)
    if (next === state) { setAnnouncement('Choose a tile beside the empty space.'); return }
    boardRef.current?.querySelectorAll<HTMLButtonElement>('[data-tile]').forEach((tile) => previousPositions.current.set(tile.dataset.tile ?? '', tile.getBoundingClientRect()))
    audio.play('piece-move')
    const movedTile = state.tiles[index]
    const solved = isFifteenSolved(next)
    pendingFocusTile.current = solved ? null : movedTile
    setState(next)
    if (solved) {
      setAnnouncement('Puzzle solved. You did it.')
      setShowCompletion(true)
    } else setAnnouncement(settings.calmStats ? 'Tile moved.' : `Move ${next.moves}.`)
  }

  const requestNewPuzzle = () => {
    if (hasProgress) setShowNewPuzzle(true)
    else startNewPuzzle()
  }

  const piecesLarge = settings.gamePieceScale === 'large' || settings.simpleMode
  return <div className="fifteen-screen space-y-3">
    <GameToolbar>
      <button type="button" onClick={requestNewPuzzle} className="zen-game-button"><GameIcon name="new" />{challenge ? 'Replay challenge' : 'New Puzzle'}</button>
      {!settings.calmStats ? <span className="ml-auto text-lg font-semibold">Moves: {state.moves}</span> : null}
    </GameToolbar>
    <p className="fifteen-status" role="status" aria-live="polite" aria-atomic="true">{announcement}</p>
    <div ref={boardRef} className={`fifteen-board ${piecesLarge ? 'fifteen-board--large' : ''}`} role="group" aria-label="Fifteen Puzzle. Use Tab or arrow keys to focus a tile, then Enter or Space to slide it into the empty space." onKeyDown={(event) => {
      const target = event.target as HTMLButtonElement
      const position = Number(target.dataset.position)
      const delta = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -4, ArrowDown: 4 }[event.key]
      if (delta === undefined || !Number.isInteger(position)) return
      event.preventDefault()
      const next = position + delta
      if (next < 0 || next > 15 || Math.abs(delta) === 1 && Math.floor(next / 4) !== Math.floor(position / 4)) return
      boardRef.current?.querySelector<HTMLButtonElement>(`[data-position="${next}"]`)?.focus()
    }}>
      {state.tiles.map((tile, index) => {
        const row = Math.floor(index / 4) + 1
        const column = index % 4 + 1
        const empty = tile === null
        const emptyIndex = state.tiles.indexOf(null)
        const movable = !empty && (Math.abs(index - emptyIndex) === 4 || Math.floor(index / 4) === Math.floor(emptyIndex / 4) && Math.abs(index - emptyIndex) === 1)
        return <button
          key={tile ?? 'empty'}
          type="button"
          className={`fifteen-tile ${empty ? 'fifteen-tile--empty' : ''}`}
          data-tile={tile ?? ''}
          data-position={index}
          data-movable={movable && !complete}
          aria-description={movable && !complete ? 'Can slide into the empty space.' : undefined}
          aria-label={empty ? `Empty space, row ${row}, column ${column}` : `Tile ${tile}, row ${row}, column ${column}`}
          aria-disabled={empty || !ready || complete}
          onClick={() => moveTile(index)}
        >{tile ?? <span aria-hidden="true">·</span>}</button>
      })}
    </div>
    <p className="fifteen-instructions">Slide neighbouring tiles. Put 1–15 in order.</p>

    {showNewPuzzle ? <GameDialog title="Start a new puzzle?" description="Starting a new puzzle replaces your unfinished arrangement." onDismiss={() => setShowNewPuzzle(false)}>
      <div className="flex flex-wrap gap-3"><button type="button" onClick={startNewPuzzle} className="zen-game-button zen-game-button--primary">{challenge ? 'Replay challenge' : 'New Puzzle'}</button><button type="button" onClick={() => setShowNewPuzzle(false)} className="zen-game-button">Keep Current Puzzle</button></div>
    </GameDialog> : null}
    {showRules ? <GameHelpExtras>{!settings.simpleMode && !challenge ? <p className="text-lg">{statistics ? `${formatFifteenStartedCount(statistics.gamesStarted)} · ${statistics.gamesCompleted} completed · best: ${statistics.bestMoves ?? 'not yet set'} moves.` : 'Statistics are stored on this device.'}</p> : null}</GameHelpExtras> : null}
    {complete && showCompletion ? <GameDialog completion title="Puzzle solved." description={settings.calmStats ? undefined : `${state.moves} moves`}>
      <div className="flex flex-wrap gap-3"><button type="button" onClick={startNewPuzzle} className="zen-game-button zen-game-button--primary">{challenge ? 'Replay challenge' : 'New Puzzle'}</button><button type="button" onClick={onBack} className="zen-game-button">{challenge ? challenge.backLabel ?? 'Back to Daily Table' : 'Back to Games'}</button></div>
    </GameDialog> : null}
  </div>
}
