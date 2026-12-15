import { audio } from '../../../audio/service'
import { useCompletionSound } from '../../../audio/useCompletionSound'
import { useEffect, useRef, useState } from 'react'
import type { AppSettings } from '../../../lib/settings'
import { createSessionId } from '../../../persistence/gameSave'
import { recordSessionStarted, recordSessionCompleted } from '../../../progression/service'
import { readStatistics, recordGameCompleted, recordGameStarted } from '../../../persistence/statistics'
import type { GameStatistics } from '../../../persistence/types'
import { GameDialog } from '../../../components/GameDialog'
import { GameHelpExtras } from '../../../components/GameHelpExtras'
import { useGameHelp } from '../../../components/gameHelpContext'
import { GameToolbar } from '../../../components/GameToolbar'
import { GameIcon } from '../../../components/GameIcon'
import { chooseComputerMove, createNoughtsState, makeNoughtsMove } from '../model/engine'
import type { Difficulty, GameMode, Mark, NoughtsState } from '../model/types'
import './noughts-polish.css'

type Props = { settings: AppSettings; onBack: () => void }
const markName = (mark: Mark) => mark === 'X' ? 'cross' : 'nought'
const playerMessage = (mark: Mark, mode: GameMode) => mode === 'computer' && mark === 'O' ? 'Computer’s turn.' : `${mark === 'X' ? 'Crosses' : 'Noughts'}’ turn.`
const MarkDrawing = ({ mark }: { mark: Mark }) => <svg viewBox="0 0 80 80" fill="none" stroke="currentColor" strokeWidth="7" strokeLinecap="round" aria-hidden="true" focusable="false">{mark === 'X' ? <path d="m20 20 40 40m0-40L20 60" /> : <circle cx="40" cy="40" r="24" />}</svg>

export const NoughtsCrossesScreen = ({ settings, onBack }: Props) => {
  const [state, setState] = useState<NoughtsState>(createNoughtsState)
  const [mode, setMode] = useState<GameMode>('two-players')
  const [difficulty, setDifficulty] = useState<Difficulty>('standard')
  const { isOpen: showRules } = useGameHelp()
  const [showNewRound, setShowNewRound] = useState(false)
  const [statistics, setStatistics] = useState<GameStatistics | null>(null)
  const computerPending = mode === 'computer' && state.status === 'playing' && state.currentPlayer === 'O'
  const [announcement, setAnnouncement] = useState('Crosses’ turn.')
  const [lastMove, setLastMove] = useState<number | null>(null)
  const session = useRef(createSessionId())
  const inputLocked = useRef(false)
  const completedSession = useRef<string | null>(null)
  const computerTimer = useRef<number | null>(null)

  useEffect(() => {
    void recordGameStarted('noughts-crosses', undefined, session.current)
    void recordSessionStarted('noughts-crosses', session.current)
  }, [])
  useEffect(() => () => { if (computerTimer.current !== null) window.clearTimeout(computerTimer.current) }, [])
  useEffect(() => {
    if (state.status === 'playing' || completedSession.current === session.current) return
    completedSession.current = session.current
    const category = state.status === 'draw'
      ? 'draw'
      : mode === 'computer'
        ? state.winner === 'X' ? 'player-win' : 'computer-win'
        : state.winner === 'X' ? 'crosses-win' : 'noughts-win'
    const moves = state.board.filter((cell) => cell !== null).length
    void recordSessionCompleted(session.current, {
      gameId: 'noughts-crosses', mode, ...(mode === 'computer' ? { difficulty } : {}), moves,
      winner: state.winner,
      outcome: state.status === 'draw' ? 'draw' : mode === 'two-players' ? 'two-player-win' : state.winner === 'X' ? 'won' : 'lost',
    })
    void recordGameCompleted('noughts-crosses', session.current, moves, undefined, category)
  }, [difficulty, mode, state])

  useEffect(() => {
    if (mode !== 'computer' || state.status !== 'playing' || state.currentPlayer !== 'O') return
    computerTimer.current = window.setTimeout(() => {
      const index = chooseComputerMove(state, difficulty)
      if (index !== null) {
        const next = makeNoughtsMove(state, index)
        audio.play('piece-move')
        setState(next)
        setLastMove(index)
        setAnnouncement(next.status === 'playing' ? 'Computer placed a nought. Crosses’ turn.' : next.status === 'draw' ? 'Computer placed a nought. It’s a draw.' : 'Computer placed a nought. Noughts win.')
      }
      inputLocked.current = false
    }, settings.reducedMotion ? 0 : 180)
    return () => { if (computerTimer.current !== null) window.clearTimeout(computerTimer.current) }
  }, [difficulty, mode, settings.reducedMotion, state])

  useEffect(() => {
    if (showRules) void readStatistics('noughts-crosses').then(setStatistics)
  }, [showRules])

  const startAgain = () => {
    if (computerTimer.current !== null) window.clearTimeout(computerTimer.current)
    inputLocked.current = false
    setState(createNoughtsState())
    setLastMove(null)
    setAnnouncement('New round. Crosses’ turn.')
    session.current = createSessionId()
    completedSession.current = null
    void recordGameStarted('noughts-crosses', undefined, session.current)
    void recordSessionStarted('noughts-crosses', session.current, { mode, difficulty })
  }

  const requestNewRound = () => {
    if (state.status === 'playing' && state.board.some((mark) => mark !== null)) setShowNewRound(true)
    else startAgain()
  }

  const chooseMode = (nextMode: GameMode) => {
    if (state.status === 'playing' && state.board.some((mark) => mark !== null)) return
    setMode(nextMode)
    if (state.status !== 'playing') {
      const nextSession = createSessionId()
      session.current = nextSession
      completedSession.current = null
      setState(createNoughtsState())
      setLastMove(null)
      void recordGameStarted('noughts-crosses', undefined, session.current)
      void recordSessionStarted('noughts-crosses', nextSession, { mode: nextMode, difficulty })
    }
    setAnnouncement('Crosses’ turn.')
  }

  useCompletionSound(state.status !== 'playing')

  const play = (index: number) => {
    if (inputLocked.current || computerPending || state.status !== 'playing' || mode === 'computer' && state.currentPlayer === 'O') return
    const next = makeNoughtsMove(state, index)
    if (next === state) return
    if (mode === 'computer' && next.status === 'playing') inputLocked.current = true
    audio.play('piece-move')
    setState(next)
    setLastMove(index)
    if (next.status === 'playing') setAnnouncement(playerMessage(next.currentPlayer, mode))
    else setAnnouncement(next.status === 'draw' ? 'It’s a draw.' : `${next.winner === 'X' ? 'Crosses' : 'Noughts'} win.`)
  }

  const completeMessage = state.status === 'draw'
    ? 'It’s a draw.'
    : mode === 'computer' && state.winner === 'X'
      ? 'You win.'
      : mode === 'computer'
        ? 'Computer wins.'
        : `${state.winner === 'X' ? 'Crosses' : 'Noughts'} win.`

  return <div className="noughts-screen space-y-3">
    <GameToolbar className="noughts-toolbar">
      <div className="noughts-mode-choices" role="group" aria-label="Game mode">
        <button type="button" className="zen-game-button" aria-pressed={mode === 'two-players'} disabled={state.status === 'playing' && state.board.some((mark) => mark !== null)} onClick={() => chooseMode('two-players')}>Two Players</button>
        <button type="button" className="zen-game-button" aria-pressed={mode === 'computer'} disabled={state.status === 'playing' && state.board.some((mark) => mark !== null)} onClick={() => chooseMode('computer')}>Play Computer</button>
      </div>
      {mode === 'computer' ? <label className="noughts-difficulty">Difficulty
        <select aria-label="Computer difficulty" value={difficulty} disabled={state.board.some((mark) => mark !== null)} onChange={(event) => setDifficulty(event.target.value as Difficulty)}>
          <option value="easy">Easy</option><option value="standard">Standard</option>
        </select>
      </label> : null}
    </GameToolbar>
    <div className="noughts-players" aria-label="Players">
      {(['X','O'] as const).map(mark=><div key={mark} className="noughts-player" data-active={state.status === 'playing' && state.currentPlayer === mark}>
        <span className={mark === 'X' ? 'noughts-mark--cross' : 'noughts-mark--nought'} aria-hidden="true"><MarkDrawing mark={mark} /></span>
        <div><strong>{mode === 'computer' ? mark === 'X' ? 'You' : 'Computer' : mark === 'X' ? 'Player 1' : 'Player 2'}</strong><small>{mark === 'X' ? 'Crosses' : 'Noughts'}</small></div>
        {state.status === 'playing' && state.currentPlayer === mark ? <><span className="noughts-player-active" aria-hidden="true">◀</span><span className="sr-only">To play.</span></> : null}
      </div>)}
    </div>
    <div className="noughts-playing-area">
    <p className="noughts-turn" aria-live="polite" aria-atomic="true"><span aria-hidden="true" className={`noughts-turn-mark ${state.currentPlayer === 'X' ? 'noughts-mark--cross' : 'noughts-mark--nought'}`}><MarkDrawing mark={state.currentPlayer} /></span>{computerPending ? 'Computer is choosing a square.' : announcement}</p>
    <div className={`noughts-board ${settings.gamePieceScale === 'large' || settings.simpleMode ? 'noughts-board--large' : ''}`} role="group" aria-label="Noughts and Crosses board">
      {state.board.map((mark, index) => {
        const row = Math.floor(index / 3) + 1
        const column = index % 3 + 1
        const label = mark ? `${markName(mark)}` : 'empty'
        const winning = state.winningLine?.includes(index) ?? false
        return <button
          key={index}
          type="button"
          className={`noughts-cell ${winning ? 'noughts-cell--winning' : ''} ${lastMove === index ? 'noughts-cell--last' : ''}`}
          aria-label={`Row ${row}, column ${column}, ${label}${winning ? ', winning line' : ''}${lastMove === index ? ', last move' : ''}`}
          aria-disabled={mark !== null || state.status !== 'playing' || computerPending || mode === 'computer' && state.currentPlayer === 'O'}
          onKeyDown={(event) => {
            const delta = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -3, ArrowDown: 3 }[event.key]
            if (delta === undefined) return
            event.preventDefault()
            const next = index + delta
            if (next < 0 || next > 8 || Math.abs(delta) === 1 && Math.floor(next / 3) !== Math.floor(index / 3)) return
            event.currentTarget.parentElement?.querySelectorAll<HTMLButtonElement>('button')[next]?.focus()
          }}
          onClick={() => play(index)}
        >
          {mark ? <span aria-hidden="true" className={mark === 'X' ? 'noughts-mark--cross' : 'noughts-mark--nought'}><span className="sr-only">{mark === 'X' ? '×' : '○'}</span><MarkDrawing mark={mark} /></span> : state.status === 'playing' && !computerPending ? <span className={`noughts-ghost ${state.currentPlayer === 'X' ? 'noughts-mark--cross' : 'noughts-mark--nought'}`} aria-hidden="true"><MarkDrawing mark={state.currentPlayer} /></span> : null}
        </button>
      })}
    </div>
    <div className="noughts-bottom-row">{!settings.calmStats ? <span>{state.board.filter(Boolean).length} moves</span> : null}<button type="button" onClick={requestNewRound} className="zen-game-button"><GameIcon name="new" />New Round</button></div>
    </div>

    {showNewRound ? <GameDialog title="Start a new round?" description="Starting a new round replaces the current board." onDismiss={() => setShowNewRound(false)}>
      <div className="flex flex-wrap gap-3"><button type="button" onClick={() => setShowNewRound(false)} className="zen-game-button">Keep current round</button><button type="button" onClick={() => { setShowNewRound(false); startAgain() }} className="zen-game-button">New Round</button></div>
    </GameDialog> : null}

    {showRules ? <GameHelpExtras>{!settings.simpleMode ? <><p>{statistics ? `${statistics.gamesStarted} rounds played · ${statistics.gamesCompleted} completed.` : 'Statistics are stored on this device.'}</p><p>{statistics ? `Crosses wins: ${statistics.completionBreakdown['crosses-win'] ?? 0} · Noughts wins: ${statistics.completionBreakdown['noughts-win'] ?? 0} · Player wins: ${statistics.completionBreakdown['player-win'] ?? 0} · Computer wins: ${statistics.completionBreakdown['computer-win'] ?? 0} · Draws: ${statistics.completionBreakdown.draw ?? 0}.` : null}</p></> : null}</GameHelpExtras> : null}
    {state.status !== 'playing' ? <GameDialog completion title={completeMessage}>
      <div className="noughts-round-recap" role="img" aria-label={`Final board. ${state.board.map((mark,index)=>`Row ${Math.floor(index/3)+1}, column ${index%3+1}, ${mark ? markName(mark) : 'empty'}`).join('. ')}`}>
        {state.board.map((mark,index)=><span key={index} aria-hidden="true" className={`${state.winningLine?.includes(index) ? 'is-winning' : ''} ${mark === 'X' ? 'noughts-mark--cross' : 'noughts-mark--nought'}`}>{mark ? <MarkDrawing mark={mark} /> : null}</span>)}
      </div>
      <p className="noughts-result-note">{state.status === 'draw' ? 'Every square filled. Ready for a rematch?' : 'Three in a row.'}</p>
      <div className="flex flex-wrap gap-3"><button type="button" onClick={startAgain} className="zen-game-button zen-game-button--primary">Play Again</button><button type="button" onClick={onBack} className="zen-game-button">Back to Games</button></div>
    </GameDialog> : null}
  </div>
}
