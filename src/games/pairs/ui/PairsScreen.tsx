import { audio } from '../../../audio/service'
import { useCompletionSound } from '../../../audio/useCompletionSound'
import type { ChallengePort } from '../../../daily/session'
import { recordSessionStarted, recordSessionCompleted } from '../../../progression/service'
import { trackGameWrites } from '../../../persistence/pendingWrites'
import { useEffect, useReducer, useRef, useState } from 'react'
import type { AppSettings } from '../../../lib/settings'
import { createSessionId, deleteActiveSave, saveActiveGame } from '../../../persistence/gameSave'
import { readStatistics, recordGameCompleted, recordGameStarted } from '../../../persistence/statistics'
import type { GameStatistics } from '../../../persistence/types'
import { GameDialog } from '../../../components/GameDialog'
import { GameHelpExtras } from '../../../components/GameHelpExtras'
import { useGameHelp } from '../../../components/gameHelpContext'
import { GameToolbar } from '../../../components/GameToolbar'
import { GameIcon } from '../../../components/GameIcon'
import { createPairsState, getHintCardId, hideMismatchedCards, isPairsComplete, revealPairCard } from '../model/engine'
import { restorePairsState, serializePairsState } from '../model/persistence'
import { PAIR_FACES, PAIRS_PER_BOARD_SIZE, type PairFaceId, type PairsBoardSize, type PairsState } from '../model/types'
import { loadPairsSave } from '../save'
import { PairFaceIcon } from './PairFaceIcon'
import { describePairsCard } from './cardAccessibility'
import './pairs-polish.css'

type Props = { challenge?: ChallengePort<PairsState>;
  settings: AppSettings
  onBack: () => void
  onSaveAvailabilityChange: (hasSave: boolean) => void
  onSaveFailure: () => void
  onSaveRecovery: () => void
}

type Action =
  | { type: 'restore'; state: PairsState }
  | { type: 'new'; state: PairsState }
  | { type: 'replace'; state: PairsState }

const reducer = (state: PairsState, action: Action): PairsState => {
  if (action.type === 'restore' || action.type === 'new' || action.type === 'replace') return action.state
  return state
}

const boardSizeLabel: Record<PairsBoardSize, string> = {
  easy: 'Easy',
  standard: 'Standard',
  more: 'More',
}

const faceLabel = (faceId: PairFaceId): string => PAIR_FACES.find(({ id }) => id === faceId)?.label ?? 'symbol'

export const PairsScreen = ({ settings, onBack, onSaveAvailabilityChange, onSaveFailure, onSaveRecovery, challenge }: Props) => {
  const [state, dispatch] = useReducer(reducer, undefined, () => challenge?.initial() ?? createPairsState('easy'))
  const [ready, setReady] = useState(false)
  const [selectedBoardSize, setSelectedBoardSize] = useState<PairsBoardSize>('easy')
  const [showNewGame, setShowNewGame] = useState(false)
  const { isOpen: showRules } = useGameHelp()
  const [showCompletion, setShowCompletion] = useState(false)
  const [mismatchPending, setMismatchPending] = useState(false)
  const [hintCardId, setHintCardId] = useState<string | null>(null)
  const [message, setMessage] = useState('')
  const [statistics, setStatistics] = useState<GameStatistics | null>(null)
  const boardStateRef = useRef(state)
  const mismatchLocked = useRef(false)
  const activeHint = useRef<string | null>(null)
  const initialContext = useRef(state)
  const session = useRef<{ sessionId: string; createdAt: string } | null>(null)
  const persistenceQueue = useRef<Promise<void>>(Promise.resolve())
  const mismatchTimer = useRef<number | null>(null)
  const hintTimer = useRef<number | null>(null)

  useEffect(() => {
    let mounted = true
    void (async () => {
      const result = await (challenge ? challenge.load() : loadPairsSave())
      if (!mounted) return
      if (result.status === 'rejected') onSaveRecovery()
      const save = result.status === 'loaded' ? result.save : null
      const restored = save ? restorePairsState(save.state) : null
      if (save && restored) {
        session.current = { sessionId: save.sessionId, createdAt: save.createdAt }
        boardStateRef.current = restored
        dispatch({ type: 'restore', state: restored })
        if (isPairsComplete(restored)) setShowCompletion(true)
      } else {
        if (save) {
          await (challenge ? challenge.remove() : deleteActiveSave('pairs'))
          onSaveRecovery()
        }
        session.current = { sessionId: createSessionId(), createdAt: new Date().toISOString() }
        if (!challenge) await recordGameStarted('pairs', undefined, session.current!.sessionId)
        await (challenge ? challenge.start(session.current!.sessionId, { boardSize: initialContext.current.boardSize }) : recordSessionStarted('pairs', session.current!.sessionId, { boardSize: initialContext.current.boardSize }))
      }
      if (mounted) setReady(true)
    })()
    return () => { mounted = false }
  }, [challenge, onSaveRecovery])

  useEffect(() => {
    if (!ready || !session.current) return
    const snapshot = serializePairsState(state)
    const currentSession = session.current
    persistenceQueue.current = persistenceQueue.current.then(async () => {
      if (isPairsComplete(snapshot)) {
        const progressionRecorded = await (challenge ? challenge.complete(currentSession.sessionId, { gameId: 'pairs', outcome: 'won', turns: snapshot.turns, boardSize: snapshot.boardSize }) : recordSessionCompleted(currentSession.sessionId, { gameId: 'pairs', outcome: 'won', turns: snapshot.turns, boardSize: snapshot.boardSize }))
        if (!progressionRecorded) await (challenge ? challenge.save(snapshot, currentSession) : saveActiveGame('pairs', snapshot, currentSession))
        const recorded = challenge ? true : await recordGameCompleted('pairs', currentSession.sessionId, snapshot.turns, undefined, snapshot.boardSize)
        if (recorded && progressionRecorded) {
          await (challenge ? challenge.remove() : deleteActiveSave('pairs'))
          onSaveAvailabilityChange(false)
        }
        return
      }
      if (await (challenge ? challenge.save(snapshot, currentSession) : saveActiveGame('pairs', snapshot, currentSession))) onSaveAvailabilityChange(true)
      else onSaveFailure()
    })
    if (challenge) challenge.track(persistenceQueue.current)
    else trackGameWrites('pairs', persistenceQueue.current)
  }, [challenge, onSaveAvailabilityChange, onSaveFailure, ready, state])

  useEffect(() => {
    if (showRules) void readStatistics('pairs').then(setStatistics)
  }, [showRules])

  useEffect(() => () => {
    if (mismatchTimer.current !== null) window.clearTimeout(mismatchTimer.current)
    if (hintTimer.current !== null) window.clearTimeout(hintTimer.current)
  }, [])

  const complete = isPairsComplete(state)
  useCompletionSound(complete, ready)
  const hasProgress = !complete && (state.turns > 0 || state.matchedPairIds.length > 0 || state.revealedCardIds.length > 0)

  const clearTransientTimers = () => {
    if (mismatchTimer.current !== null) window.clearTimeout(mismatchTimer.current)
    if (hintTimer.current !== null) window.clearTimeout(hintTimer.current)
    mismatchTimer.current = null
    hintTimer.current = null
    setMismatchPending(false)
    setHintCardId(null)
    mismatchLocked.current = false
    activeHint.current = null
  }

  const startNewGame = (boardSize = selectedBoardSize) => {
    clearTransientTimers()
    const nextSession = { sessionId: createSessionId(), createdAt: new Date().toISOString() }
    session.current = nextSession
    persistenceQueue.current = persistenceQueue.current.then(async () => {
      if (!challenge) await recordGameStarted('pairs', undefined, nextSession.sessionId)
      await (challenge ? challenge.start(nextSession.sessionId, { boardSize }) : recordSessionStarted('pairs', nextSession.sessionId, { boardSize }))
    })
    const nextState = challenge?.initial() ?? createPairsState(boardSize)
    boardStateRef.current = nextState
    dispatch({ type: 'new', state: nextState })
    setSelectedBoardSize(boardSize)
    setMessage('')
    setShowNewGame(false)
    setShowCompletion(false)
  }

  const keepCurrentGame = () => {
    setShowNewGame(false)
    if (complete) setShowCompletion(true)
  }

  const onReveal = (cardId: string) => {
    if (!ready || mismatchLocked.current || activeHint.current) return
    const result = revealPairCard(boardStateRef.current, cardId)
    if (result.result === 'ignored') return
    audio.play(result.result === 'match' ? 'match' : 'card-turn')
    boardStateRef.current = result.state
    dispatch({ type: 'replace', state: result.state })
    if (result.result === 'first') {
      const card = result.state.cards.find(item => item.id === cardId)!
      setMessage(`${faceLabel(card.pairId)} revealed. Choose one more card.`)
    } else if (result.result === 'match') {
      const card = result.state.cards.find(item => item.id === cardId)!
      setMessage(`${faceLabel(card.pairId)} pair found.`)
      if (isPairsComplete(result.state)) setShowCompletion(true)
    } else {
      mismatchLocked.current = true
      setMismatchPending(true)
      setMessage('Not a match. Take a moment to look at both cards.')
      mismatchTimer.current = window.setTimeout(() => {
        const nextState = hideMismatchedCards(boardStateRef.current)
        boardStateRef.current = nextState
        dispatch({ type: 'replace', state: nextState })
        mismatchLocked.current = false
        setMismatchPending(false)
        mismatchTimer.current = null
        setMessage('The cards are face down again. Choose a card to continue.')
      }, 2200)
    }
  }

  const requestHint = () => {
    if (mismatchLocked.current || activeHint.current) return
    const currentState = boardStateRef.current
    const cardId = getHintCardId(currentState)
    const card = currentState.cards.find((item) => item.id === cardId)
    if (!card) {
      setMessage('Every pair has been found.')
      return
    }
    activeHint.current = card.id
    setHintCardId(card.id)
    setMessage(`Hint: this card is a ${faceLabel(card.pairId)}. It will turn back over shortly.`)
    hintTimer.current = window.setTimeout(() => {
      setHintCardId(null)
      activeHint.current = null
      hintTimer.current = null
      setMessage('Hint finished. Choose a card to continue.')
    }, 3000)
  }

  if (!ready) return <div role="status" aria-live="polite" className="zen-game-message">Loading Pairs…</div>

  const isMatched = (pairId: PairFaceId): boolean => state.matchedPairIds.includes(pairId)

  return (
    <div className={`pairs-screen space-y-3 ${settings.reducedMotion ? 'motion-reduce' : 'pairs-screen--animated'}`}>
      <GameToolbar>
        <button type="button" onClick={() => { setSelectedBoardSize(state.boardSize); setShowNewGame(true) }} className="zen-game-button"><GameIcon name="new" />{challenge ? 'Replay challenge' : 'New Game'}</button>
        <button type="button" onClick={requestHint} disabled={complete || mismatchPending || Boolean(hintCardId)} className="zen-game-button"><GameIcon name="hint" />Hint</button>
        {!settings.calmStats ? <span className="ml-auto text-lg font-semibold">Turns: {state.turns}</span> : null}
      </GameToolbar>

      <div className="pairs-playing-area">
        <div className="pairs-board-heading">
          <p className="text-lg font-semibold">{boardSizeLabel[state.boardSize]} · {PAIRS_PER_BOARD_SIZE[state.boardSize]} pairs</p>
          <p className="text-base">{state.matchedPairIds.length} of {PAIRS_PER_BOARD_SIZE[state.boardSize]} pairs found</p>
        </div>
        <div className="pairs-collection" role="img" aria-label={`${state.matchedPairIds.length} of ${PAIRS_PER_BOARD_SIZE[state.boardSize]} pairs found`}>
          {Array.from({length:PAIRS_PER_BOARD_SIZE[state.boardSize]},(_,index) => <span key={index} className={`pairs-collection__slot ${state.matchedPairIds[index] ? 'is-filled' : ''}`} aria-hidden="true">{state.matchedPairIds[index] ? <PairFaceIcon face={state.matchedPairIds[index]} /> : <span>◇</span>}</span>)}
        </div>
        <div
          role="group"
          aria-label={`${boardSizeLabel[state.boardSize]} Pairs cards`}
          data-size={state.boardSize}
          className={`pairs-table-surface pairs-grid ${settings.gamePieceScale === 'large' ? 'pairs-grid--large' : ''}`}
        >
          {state.cards.map((card, index) => {
            const matched = isMatched(card.pairId)
            const revealed = matched || state.revealedCardIds.includes(card.id) || hintCardId === card.id
            const hinted = hintCardId === card.id
            const classes = [
              'pairs-card relative flex aspect-[4/5] min-h-0 min-w-0 flex-col items-center justify-center gap-1 rounded-md border-2 p-1 text-zinc-950 focus-visible:z-10',
              revealed ? 'pairs-card--face-up' : 'pairs-card--hidden',
              matched ? 'pairs-card--matched' : '',
              hinted ? 'pairs-card--hinted' : '',
              !matched && state.revealedCardIds.includes(card.id) ? 'pairs-card--selected' : '',
              mismatchPending && state.revealedCardIds.includes(card.id) ? 'pairs-card--mismatch' : '',
            ].filter(Boolean).join(' ')
            const description = describePairsCard(index, card, revealed, matched, hinted)
            return (
              <button
                key={card.id}
                type="button"
                aria-label={description}
                aria-disabled={matched || mismatchPending || Boolean(hintCardId)}
                aria-pressed={revealed}
                data-face={revealed ? card.pairId : undefined}
                className={classes}
                onClick={() => onReveal(card.id)}
              >
                {revealed ? <span className="pairs-face-medallion"><PairFaceIcon face={card.pairId} /></span> : <span aria-hidden="true" className="pairs-card-back-mark"><svg viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M24 5 43 24 24 43 5 24Z" /><path d="m24 13 11 11-11 11-11-11Z" /><circle cx="24" cy="24" r="3" /></svg></span>}
                {matched ? <span className="pairs-matched-label" aria-hidden="true">✓</span> : null}
                {hinted ? <span className="sr-only">Shown by hint</span> : null}
              </button>
            )
          })}
        </div>
        <p className="min-h-7 text-base" role="status" aria-live="polite" aria-atomic="true">{message || 'Turn two cards. Find the same picture to make a pair.'}</p>
      </div>

      {showNewGame ? (
        <GameDialog
          title="New Pairs game"
          description={challenge ? 'Replay the same cards and board size. Only this attempt is replaced.' : hasProgress ? 'Starting a new game replaces your current progress. Choose a board size, then confirm to continue.' : 'Choose how many pairs to find.'}
          onDismiss={keepCurrentGame}
        >
          <div className="pairs-size-options" role="group" aria-label="Board size">
            {(challenge ? [state.boardSize] : ['easy', 'standard', 'more'] as const).map((size) => (
              <button key={size} type="button" onClick={() => setSelectedBoardSize(size)} aria-pressed={selectedBoardSize === size} className={`zen-game-button ${selectedBoardSize === size ? 'pairs-size-selected' : ''}`}>
                <span className={`pairs-size-preview pairs-size-preview--${size}`} aria-hidden="true">{Array.from({length:PAIRS_PER_BOARD_SIZE[size]*2},(_,index)=><i key={index} />)}</span><span>{boardSizeLabel[size]} · {PAIRS_PER_BOARD_SIZE[size]} pairs</span>
              </button>
            ))}
          </div>
          <div className="flex flex-wrap gap-3">
            <button type="button" onClick={keepCurrentGame} className="zen-game-button">Keep current game</button>
            <button type="button" onClick={() => startNewGame()} className="zen-game-button">Start new game</button>
          </div>
        </GameDialog>
      ) : null}

      {showRules ? (<GameHelpExtras>{!settings.simpleMode && !challenge ? <section aria-label="Pairs statistics">
              <h3 className="font-bold">Statistics</h3>
              {statistics ? <p>{statistics.gamesStarted} games started · {statistics.gamesCompleted} completed · 6 pairs: {statistics.completionBreakdown.easy ?? 0}, 8 pairs: {statistics.completionBreakdown.standard ?? 0}, 12 pairs: {statistics.completionBreakdown.more ?? 0}</p> : <p>Statistics are stored on this device.</p>}
            </section> : null}</GameHelpExtras>
      ) : null}

      {complete && showCompletion ? (
        <GameDialog completion title="Every pair found." description={settings.calmStats ? undefined : `${state.turns} ${state.turns === 1 ? 'turn' : 'turns'}`}>
          <div className="flex flex-wrap gap-3">
            <button type="button" onClick={() => { setSelectedBoardSize(state.boardSize); setShowCompletion(false); setShowNewGame(true) }} className="zen-game-button zen-game-button--primary">{challenge ? 'Replay challenge' : 'New Game'}</button>
            <button type="button" onClick={onBack} className="zen-game-button">{challenge ? challenge.backLabel ?? 'Back to Daily Table' : 'Back to Games'}</button>
          </div>
        </GameDialog>
      ) : null}
    </div>
  )
}
