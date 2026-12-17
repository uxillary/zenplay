import { useLocale } from '../../../i18n/localeContext'
import { audio } from '../../../audio/service'
import { useCompletionSound } from '../../../audio/useCompletionSound'
import type { ChallengePort } from '../../../daily/session'
import { recordSessionStarted, recordSessionCompleted } from '../../../progression/service'
import { trackGameWrites } from '../../../persistence/pendingWrites'
import { useEffect, useMemo, useReducer, useRef, useState } from 'react'
import type { KeyboardEvent } from 'react'
import type { AppSettings } from '../../../lib/settings'
import { createSessionId, deleteActiveSave, saveActiveGame } from '../../../persistence/gameSave'
import { readStatistics, recordGameCompleted, recordGameStarted } from '../../../persistence/statistics'
import type { GameStatistics } from '../../../persistence/types'
import { GameDialog } from '../../../components/GameDialog'
import { GameHelpExtras } from '../../../components/GameHelpExtras'
import { useGameHelp } from '../../../components/gameHelpContext'
import { GameToolbar } from '../../../components/GameToolbar'
import { GameIcon } from '../../../components/GameIcon'
import { createSudokuState, enterValue, eraseCell, fillHint, setShowMistakes, toggleNote, undoSudoku } from '../model/engine'
import { findSudokuPuzzle, getPuzzleForNewGame } from '../model/puzzles'
import { getConflictingCells, isSudokuComplete } from '../model/rules'
import { restoreSudokuState, serializeSudokuState } from '../model/persistence'
import type { SudokuDifficulty, SudokuState } from '../model/types'
import { loadSudokuSave } from '../save'
import { sudokuEntryFeedback } from './entryFeedback'
import './sudoku-polish.css'

type Props = { challenge?: ChallengePort<SudokuState>;
  settings: AppSettings
  onBack: () => void
  onSaveAvailabilityChange: (hasSave: boolean) => void
  onSaveFailure: () => void
  onSaveRecovery: () => void
}

type Action =
  | { type: 'restore'; state: SudokuState }
  | { type: 'new'; state: SudokuState }
  | { type: 'value'; cell: number; value: number }
  | { type: 'erase'; cell: number }
  | { type: 'note'; cell: number; value: number }
  | { type: 'hint' }
  | { type: 'undo' }
  | { type: 'show-mistakes'; value: boolean }

const reducer = (state: SudokuState, action: Action): SudokuState => {
  if (action.type === 'restore' || action.type === 'new') return action.state
  if (action.type === 'value') return enterValue(state, action.cell, action.value)
  if (action.type === 'erase') return eraseCell(state, action.cell)
  if (action.type === 'note') return toggleNote(state, action.cell, action.value)
  if (action.type === 'hint') return fillHint(state)
  if (action.type === 'undo') return undoSudoku(state)
  if (action.type === 'show-mistakes') return setShowMistakes(state, action.value)
  return state
}

const difficulties: SudokuDifficulty[] = ['easy', 'medium', 'hard']
const difficultyName = (difficulty: SudokuDifficulty): string => difficulty[0].toUpperCase() + difficulty.slice(1)

const cellDescription = (
  state: SudokuState,
  cell: number,
  conflicting: Set<number>,
  hintCell: number | null,
  t: ReturnType<typeof useLocale>['t'],
): string => {
  const puzzle = findSudokuPuzzle(state.puzzleId)
  const row = Math.floor(cell / 9) + 1
  const column = cell % 9 + 1
  const value = state.values[cell]
  const given = puzzle?.givens[cell] !== 0
  const parts = [t('Row {row}', { row }), t('column {column}', { column }), value === 0 ? t('empty') : String(value), t(given ? 'given' : value === 0 ? 'editable' : 'entered')]
  if (state.notes[cell].length > 0) parts.push(t('notes {notes}', { notes: state.notes[cell].join(', ') }))
  if (state.showMistakes && value !== 0 && (conflicting.has(cell) || value !== puzzle?.solution[cell])) parts.push(t('mistake'))
  if (hintCell === cell) parts.push(t('hint'))
  return parts.join(', ')
}

export const SudokuScreen = ({ settings, onBack, onSaveAvailabilityChange, onSaveFailure, onSaveRecovery, challenge }: Props) => {
  const { t, language } = useLocale()
  const [state, dispatch] = useReducer(reducer, undefined, () => challenge?.initial() ?? createSudokuState('easy-1'))
  const [ready, setReady] = useState(false)
  const [selectedCell, setSelectedCell] = useState(() => Math.max(0, findSudokuPuzzle('easy-1')?.givens.findIndex((value) => value === 0) ?? 0))
  const [notesMode, setNotesMode] = useState(false)
  const [message, setMessage] = useState('')
  const [hintCell, setHintCell] = useState<number | null>(null)
  const [showNewPuzzle, setShowNewPuzzle] = useState(false)
  const { isOpen: showRules } = useGameHelp()
  const [newDifficulty, setNewDifficulty] = useState<SudokuDifficulty>('easy')
  const [statistics, setStatistics] = useState<GameStatistics | null>(null)
  const [visitSeconds, setVisitSeconds] = useState(0)
  const initialContext = useRef(state)
  const session = useRef<{ sessionId: string; createdAt: string } | null>(null)
  const persistenceQueue = useRef<Promise<void>>(Promise.resolve())
  const cellRefs = useRef<Array<HTMLButtonElement | null>>([])
  const moveFocusAfterSelection = useRef(false)
  const puzzle = useMemo(() => findSudokuPuzzle(state.puzzleId), [state.puzzleId])
  const conflicts = useMemo(() => getConflictingCells(state.values), [state.values])
  const complete = Boolean(puzzle && isSudokuComplete(state, puzzle))
  useCompletionSound(complete, ready)

  // An optional, quiet visit timer. Never infer playing time from a save's age.
  useEffect(() => {
    if (!ready || complete || !settings.timer || settings.calmStats) return
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible' && !showNewPuzzle && !showRules) setVisitSeconds(seconds => seconds + 1)
    }, 1000)
    return () => window.clearInterval(timer)
  }, [ready, complete, settings.timer, settings.calmStats, showNewPuzzle, showRules])

  useEffect(() => {
    let mounted = true
    void (async () => {
      const result = await (challenge ? challenge.load() : loadSudokuSave())
      if (!mounted) return
      if (result.status === 'rejected') onSaveRecovery()
      const saved = result.status === 'loaded' ? result.save : null
      const restored = saved ? restoreSudokuState(saved.state) : null
      if (saved && restored) {
        session.current = { sessionId: saved.sessionId, createdAt: saved.createdAt }
        dispatch({ type: 'restore', state: restored })
        const firstEditable = restored.values.findIndex((value, index) => findSudokuPuzzle(restored.puzzleId)?.givens[index] === 0 && value === 0)
        if (firstEditable >= 0) setSelectedCell(firstEditable)
      } else {
        if (saved) {
          await (challenge ? challenge.remove() : deleteActiveSave('sudoku'))
          onSaveRecovery()
        }
        session.current = { sessionId: createSessionId(), createdAt: new Date().toISOString() }
        if (!challenge) await recordGameStarted('sudoku', undefined, session.current!.sessionId)
        await (challenge ? challenge.start(session.current!.sessionId, { puzzleId: initialContext.current.puzzleId, difficulty: initialContext.current.difficulty }) : recordSessionStarted('sudoku', session.current!.sessionId, { puzzleId: initialContext.current.puzzleId, difficulty: initialContext.current.difficulty }))
      }
      if (mounted) setReady(true)
    })()
    return () => { mounted = false }
  }, [challenge, onSaveRecovery])

  useEffect(() => {
    if (!ready || !session.current || !puzzle) return
    const snapshot = serializeSudokuState(state)
    const currentSession = session.current
    persistenceQueue.current = persistenceQueue.current.then(async () => {
      if (isSudokuComplete(snapshot, puzzle)) {
        const progressionRecorded = await (challenge ? challenge.complete(currentSession.sessionId, { gameId: 'sudoku', outcome: 'solved', puzzleId: snapshot.puzzleId, difficulty: snapshot.difficulty }) : recordSessionCompleted(currentSession.sessionId, { gameId: 'sudoku', outcome: 'solved', puzzleId: snapshot.puzzleId, difficulty: snapshot.difficulty }))
        if (!progressionRecorded) await (challenge ? challenge.save(snapshot, currentSession) : saveActiveGame('sudoku', snapshot, currentSession))
        const recorded = challenge ? true : await recordGameCompleted('sudoku', currentSession.sessionId, snapshot.history.length, undefined, snapshot.difficulty)
        if (recorded && progressionRecorded) {
          await (challenge ? challenge.remove() : deleteActiveSave('sudoku'))
          onSaveAvailabilityChange(false)
        }
        return
      }
      if (await (challenge ? challenge.save(snapshot, currentSession) : saveActiveGame('sudoku', snapshot, currentSession))) onSaveAvailabilityChange(true)
      else onSaveFailure()
    })
    if (challenge) challenge.track(persistenceQueue.current)
    else trackGameWrites('sudoku', persistenceQueue.current)
  }, [challenge, onSaveAvailabilityChange, onSaveFailure, puzzle, ready, state])

  useEffect(() => {
    if (!moveFocusAfterSelection.current) return
    cellRefs.current[selectedCell]?.focus()
    moveFocusAfterSelection.current = false
  }, [selectedCell])

  useEffect(() => {
    if (showNewPuzzle || showRules) void readStatistics('sudoku').then(setStatistics)
  }, [showNewPuzzle, showRules])

  const updateCell = (value: number) => {
    if (!puzzle || puzzle.givens[selectedCell] !== 0) {
      setMessage(t('This is a given number. Choose an editable cell to add your own.'))
      return
    }
    if (notesMode) {
      if (state.values[selectedCell] !== 0) { setMessage(t('Erase this entry before adding pencil notes.')); return }
      audio.play('number-place')
      dispatch({ type: 'note', cell: selectedCell, value })
      setMessage(t(state.notes[selectedCell].includes(value) ? 'Note {value} removed.' : 'Note {value} added.', { value }))
    } else {
      if (state.values[selectedCell] !== value) audio.play('number-place')
      dispatch({ type: 'value', cell: selectedCell, value })
      setMessage(sudokuEntryFeedback(state, puzzle, selectedCell, value, language))
    }
    setHintCell(null)
  }

  const eraseSelected = () => {
    if (!puzzle || puzzle.givens[selectedCell] !== 0) {
      setMessage(t('Given numbers cannot be changed.'))
      return
    }
    dispatch({ type: 'erase', cell: selectedCell })
    setHintCell(null)
    setMessage(t('Cleared row {row}, column {column}.', { row: Math.floor(selectedCell / 9) + 1, column: selectedCell % 9 + 1 }))
  }

  const requestHint = () => {
    const next = fillHint(state)
    if (next === state) {
      setMessage(t('Every entry already matches the puzzle.'))
      return
    }
    const hinted = next.lastHintedCell
    dispatch({ type: 'hint' })
    setNotesMode(false)
    setHintCell(hinted)
    if (hinted !== null) setSelectedCell(hinted)
    if (hinted !== null) setMessage(t('A hint was filled in row {row}, column {column}.', { row: Math.floor(hinted / 9) + 1, column: hinted % 9 + 1 }))
  }

  const startNewPuzzle = (difficulty = newDifficulty) => {
    const nextPuzzle = challenge ? findSudokuPuzzle(challenge.definition.contentId)! : getPuzzleForNewGame(difficulty, state.puzzleId)
    const nextSession = { sessionId: createSessionId(), createdAt: new Date().toISOString() }
    session.current = nextSession
    persistenceQueue.current = persistenceQueue.current.then(async () => {
      if (!challenge) await recordGameStarted('sudoku', undefined, nextSession.sessionId)
      await (challenge ? challenge.start(nextSession.sessionId, { puzzleId: nextPuzzle.id, difficulty: nextPuzzle.difficulty }) : recordSessionStarted('sudoku', nextSession.sessionId, { puzzleId: nextPuzzle.id, difficulty }))
    })
    dispatch({ type: 'new', state: challenge?.initial() ?? createSudokuState(nextPuzzle.id, state.showMistakes) })
    setSelectedCell(nextPuzzle.givens.findIndex((value) => value === 0))
    setHintCell(null)
    setMessage('')
    setNotesMode(false)
    setVisitSeconds(0)
    setShowNewPuzzle(false)
  }

  const onGridKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key.toLowerCase() === 'n' && !event.ctrlKey && !event.metaKey && !event.altKey) {
      event.preventDefault()
      setNotesMode(active => !active)
      setMessage('')
      return
    }
    if (event.key.toLowerCase() === 'z' && (event.ctrlKey || event.metaKey)) {
      event.preventDefault()
      dispatch({ type: 'undo' }); setHintCell(null); setMessage(t('Undid the last change.'))
      return
    }
    if (event.ctrlKey || event.metaKey || event.altKey) return
    const row = Math.floor(selectedCell / 9)
    const column = selectedCell % 9
    const arrows: Record<string, [number, number]> = {
      ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1],
    }
    const delta = arrows[event.key]
    if (delta) {
      event.preventDefault()
      const nextRow = Math.max(0, Math.min(8, row + delta[0]))
      const nextColumn = Math.max(0, Math.min(8, column + delta[1]))
      moveFocusAfterSelection.current = true
      setSelectedCell(nextRow * 9 + nextColumn)
      setMessage('')
      return
    }
    if (/^[1-9]$/.test(event.key)) {
      event.preventDefault()
      updateCell(Number(event.key))
      return
    }
    if (event.key === 'Backspace' || event.key === 'Delete') {
      event.preventDefault()
      eraseSelected()
    }
  }

  if (!ready || !puzzle) return <div role="status" aria-live="polite" className="zen-game-message">{t("Loading Sudoku…")}</div>

  const selectedRow = Math.floor(selectedCell / 9)
  const selectedColumn = selectedCell % 9
  const matchedValue = state.values[selectedCell]
  const filled = state.values.filter(value => value !== 0).length
  const digitCounts = Array.from({ length: 9 }, (_, index) => state.values.filter(value => value === index + 1).length)
  const placedDigits = digitCounts.map((count, index) => count === 9 && !state.values.some((value, cell) => value === index + 1 && conflicts.has(cell)))
  const onWrong = (index: number): boolean => state.showMistakes && state.values[index] !== 0
    && (conflicts.has(index) || state.values[index] !== puzzle.solution[index])

  return (
    <div className={`sudoku-screen puzzle-workspace ${settings.reducedMotion ? 'motion-reduce' : ''}`} data-entry-mode={notesMode ? 'notes' : 'numbers'}>
      <GameToolbar className="sudoku-toolbar">
        <button type="button" onClick={() => { setNewDifficulty(state.difficulty); setShowNewPuzzle(true) }} className="zen-game-button zen-game-button--primary"><GameIcon name="new" />{t(challenge ? 'Replay challenge' : 'New Puzzle')}</button>
        {settings.timer && !settings.calmStats ? <span className="puzzle-timer" title={t("Active time this visit. Pauses while this page is hidden.")}>{t("This visit")}<span>{Math.floor(visitSeconds / 60)}:{String(visitSeconds % 60).padStart(2, '0')}</span></span> : null}
      </GameToolbar>

      <div className="puzzle-sheet sudoku-sheet">
      <div className="sudoku-context puzzle-heading"><button type="button" className="sudoku-difficulty" aria-label={t('Change difficulty, currently {difficulty}', { difficulty: t(difficultyName(state.difficulty)) })} onClick={() => { setNewDifficulty(state.difficulty); setShowNewPuzzle(true) }}>{t(difficultyName(state.difficulty))}<span aria-hidden="true">⌄</span></button>{!settings.calmStats ? <span>{t('{count} cells to fill', { count: 81 - filled })}<span className="puzzle-count">{filled} / 81</span></span> : null}</div>
      {!settings.calmStats ? <progress className="puzzle-progress" value={filled} max={81} aria-label={t("Sudoku cells filled")} /> : null}
      <div className={`sudoku-layout ${settings.handedness === 'left' ? 'sudoku-layout--left' : ''}`}>
        <div className="sudoku-playing-area">
          <div
            role="grid"
            aria-label={t('{difficulty} Sudoku puzzle', { difficulty: t(difficultyName(state.difficulty)) })}
            onKeyDown={onGridKeyDown}
            className={`sudoku-board flex aspect-square w-full flex-col ${settings.gamePieceScale === 'large' ? 'sudoku-board--large' : ''}`}
          >
            {Array.from({ length: 9 }, (_, row) => (
              <div role="row" key={`row-${row}`} className="grid min-h-0 flex-1 grid-cols-9">
                {Array.from({ length: 9 }, (_, column) => {
                  const index = row * 9 + column
                  const value = state.values[index]
                  const given = puzzle.givens[index] !== 0
                  const selected = index === selectedCell
                  const related = row === selectedRow || column === selectedColumn
                    || Math.floor(row / 3) === Math.floor(selectedRow / 3) && Math.floor(column / 3) === Math.floor(selectedColumn / 3)
                  const matching = matchedValue !== 0 && value === matchedValue
                  const classes = [
                    'sudoku-cell relative flex min-h-0 min-w-0 items-center justify-center border-b border-r p-0 text-[clamp(0.8rem,4.4vw,1.7rem)] leading-none focus-visible:z-10',
                    column % 3 === 2 && column < 8 ? 'sudoku-box-right' : '',
                    row % 3 === 2 && row < 8 ? 'sudoku-box-bottom' : '',
                    given ? 'sudoku-given' : 'sudoku-entry',
                    related ? 'sudoku-related-cell' : '',
                    matching ? 'sudoku-matching-value' : '',
                    onWrong(index) ? 'sudoku-mistake' : '',
                    selected ? 'sudoku-selected-cell z-[1]' : '',
                    hintCell === index ? 'sudoku-hinted-cell' : '',
                  ].filter(Boolean).join(' ')
                  const description = cellDescription(state, index, conflicts, hintCell, t)
                  return (
                    <button
                      key={index}
                      ref={(element) => { cellRefs.current[index] = element }}
                      type="button"
                      role="gridcell"
                      aria-label={description}
                      aria-selected={selected}
                      aria-readonly={given}
                      aria-invalid={onWrong(index) || undefined}
                      tabIndex={selected ? 0 : -1}
                      className={classes}
                      onClick={() => { setSelectedCell(index); setMessage('') }}
                    >
                      {value !== 0 ? <span key={value} className={!given ? 'sudoku-digit-entered' : undefined}>{value}</span> : state.notes[index].length > 0 ? (
                        <span aria-hidden="true" className={`sudoku-notes grid h-full w-full grid-cols-3 grid-rows-3 items-center justify-items-center text-[0.55rem] leading-none sm:text-xs ${settings.gamePieceScale === 'large' ? 'sudoku-notes--large' : ''}`}>
                          {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((digit) => <span key={digit}>{state.notes[index].includes(digit) ? digit : ''}</span>)}
                        </span>
                      ) : null}
                    </button>
                  )
                })}
              </div>
            ))}
          </div>
        </div>

        <section className="sudoku-controls" aria-label={t("Sudoku controls")}>
          <div className="sudoku-selection"><p>{t('Row {row} / Column {column}', { row: selectedRow + 1, column: selectedColumn + 1 })}</p><span>{puzzle.givens[selectedCell] ? t('Given number') : notesMode ? <><GameIcon name="notes" />{t("Pencil notes")}</> : t('Your entry')}</span></div>
          <div className={`sudoku-number-pad ${settings.gamePieceScale === 'large' ? 'sudoku-number-pad--large' : ''}`} role="group" aria-label={t("Number pad")}>
            {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((digit) => (
              <button key={digit} type="button" onClick={() => updateCell(digit)} className={`zen-game-button sudoku-number-button ${placedDigits[digit - 1] ? 'sudoku-number-complete' : ''} ${notesMode && state.notes[selectedCell].includes(digit) || !notesMode && matchedValue === digit ? 'sudoku-number-current' : ''}`} aria-pressed={notesMode ? state.notes[selectedCell].includes(digit) : undefined} aria-label={t(notesMode ? 'Toggle note {digit}' : 'Enter {digit}', { digit })} aria-description={t('{count} remaining by count', { count: Math.max(0, 9 - digitCounts[digit - 1]) })}><span>{digit}</span>{!settings.calmStats ? <small aria-hidden="true">{placedDigits[digit - 1] ? '✓' : Math.max(0, 9 - digitCounts[digit - 1])}</small> : null}</button>
            ))}
            <button type="button" onClick={eraseSelected} className="zen-game-button sudoku-erase" aria-label={t("Erase")}><GameIcon name="erase" /><span>{t("Erase")}</span></button>
          </div>
          <div className="sudoku-tools">
            <button type="button" onClick={() => { setNotesMode((active) => !active); setMessage('') }} aria-pressed={notesMode} className={`zen-game-button ${notesMode ? 'sudoku-mode-on' : ''}`}><GameIcon name="notes" />{t(notesMode ? 'Notes on' : 'Notes')}</button>
            <button type="button" onClick={() => { dispatch({ type: 'undo' }); setHintCell(null); setMessage(t('Undid the last change.')) }} disabled={state.history.length === 0} className="zen-game-button"><GameIcon name="undo" />{t("Undo")}</button>
            <button type="button" onClick={requestHint} disabled={complete} className="zen-game-button"><GameIcon name="hint" />{t("Hint")}</button>
          </div>
          <div className="sudoku-options">
            <button type="button" onClick={() => { dispatch({ type: 'show-mistakes', value: !state.showMistakes }); setMessage('') }} aria-pressed={state.showMistakes} className="zen-game-button">{t(state.showMistakes ? 'Mistakes: On' : 'Mistakes: Off')}</button>
            {!settings.calmStats ? <span className="sudoku-count-guide">{t("Small key numbers = left by count")}</span> : null}
          </div>
          <p className="sudoku-keyboard-guide">{t("Arrow keys to move · 1–9 to enter")}<br />{t("N for notes · Delete to erase · Ctrl/⌘ Z to undo")}</p>
        </section>
      </div>
      <p className="sudoku-feedback" role="status" aria-live="polite">{message || (t(puzzle.givens[selectedCell] ? 'A starting clue. Choose an editable cell to add a number.' : notesMode ? 'Pencil mode: tap numbers to add or remove possibilities.' : 'Choose a number for the selected cell. Notes keeps your possibilities in pencil.'))}</p>
      </div>

      {showNewPuzzle ? (
        <GameDialog title={t(challenge ? 'Replay this challenge?' : 'New Sudoku puzzle')} description={t(challenge ? 'The same dated puzzle and difficulty. Only this attempt is replaced.' : 'Choose a difficulty. Your current puzzle stays available until you start the new one.')} onDismiss={() => setShowNewPuzzle(false)}>
          <div className="max-h-[60vh] space-y-4 overflow-y-auto">
            <section className="space-y-2">
              <h3 className="font-bold">{t("Difficulty")}</h3>
              <div className="sudoku-difficulty-choices">
                {(challenge ? [state.difficulty] : difficulties).map((difficulty) => (
                  <button key={difficulty} type="button" aria-label={t(difficultyName(difficulty))} aria-describedby={`sudoku-${difficulty}-description`} onClick={() => setNewDifficulty(difficulty)} aria-pressed={newDifficulty === difficulty} className={`zen-game-button sudoku-difficulty-choice ${newDifficulty === difficulty ? 'sudoku-mode-on' : ''}`}><span className={`sudoku-choice-art sudoku-choice-art--${difficulty}`} aria-hidden="true">{Array.from({length:9},(_,index)=><i key={index} />)}</span><span><strong>{t(difficultyName(difficulty))}</strong><small id={`sudoku-${difficulty}-description`}>{t(difficulty === 'easy' ? 'More starting clues. Settle into the grid.' : difficulty === 'medium' ? 'A little more room to work things out.' : 'Fewer starting clues. Take your time.')}</small></span><span className="sudoku-choice-check" aria-hidden="true">{newDifficulty === difficulty ? '✓' : '○'}</span></button>
                ))}
              </div>
              <p className="sudoku-choice-note">{t("Your progress is kept until you choose Start new puzzle.")}</p>
            </section>
          </div>
          <div className="flex flex-wrap gap-3">
            <button type="button" onClick={() => setShowNewPuzzle(false)} className="zen-game-button">{t("Keep current puzzle")}</button>
            <button type="button" onClick={() => startNewPuzzle()} className="zen-game-button">{t("Start new puzzle")}</button>
          </div>
        </GameDialog>
      ) : null}

      {showRules ? (<GameHelpExtras>{!settings.simpleMode && !challenge ? <section aria-label={t("Sudoku statistics")}>
              <h3 className="font-bold">{t("Statistics")}</h3>
              {statistics ? <p>{t('{started} puzzles started · {completed} completed · Easy {easy}, Medium {medium}, Hard {hard}', { started: statistics.gamesStarted, completed: statistics.gamesCompleted, easy: statistics.completionBreakdown.easy ?? 0, medium: statistics.completionBreakdown.medium ?? 0, hard: statistics.completionBreakdown.hard ?? 0 })}</p> : <p>{t("Statistics are stored on this device.")}</p>}
            </section> : null}</GameHelpExtras>
      ) : null}

      {complete ? (
        <GameDialog completion title={t("Beautifully solved.")} >
          <div className="flex flex-wrap gap-3">
            <button type="button" onClick={() => startNewPuzzle(state.difficulty)} className="zen-game-button">{t(challenge ? 'Replay challenge' : 'New Puzzle')}</button>
            <button type="button" onClick={onBack} className="zen-game-button">{t(challenge ? challenge.backLabel ?? 'Back to Daily Table' : 'Back to Games')}</button>
          </div>
        </GameDialog>
      ) : null}
    </div>
  )
}
