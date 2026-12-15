import { audio } from '../../../audio/service'
import { useCompletionSound } from '../../../audio/useCompletionSound'
import type { ChallengePort } from '../../../daily/session'
import { recordSessionStarted, recordSessionCompleted } from '../../../progression/service'
import { trackGameWrites } from '../../../persistence/pendingWrites'
import { useEffect, useRef, useState } from 'react'
import type { PointerEvent as ReactPointerEvent } from 'react'
import type { AppSettings } from '../../../lib/settings'
import { createSessionId, deleteActiveSave, saveActiveGame } from '../../../persistence/gameSave'
import { readStatistics, recordGameCompleted, recordGameStarted } from '../../../persistence/statistics'
import type { GameStatistics } from '../../../persistence/types'
import { GameDialog } from '../../../components/GameDialog'
import { GameHelpExtras } from '../../../components/GameHelpExtras'
import { useGameHelp } from '../../../components/gameHelpContext'
import { GameToolbar } from '../../../components/GameToolbar'
import { GameIcon } from '../../../components/GameIcon'
import { createWordSearchState, getWordPath, getWordSearchHint, isWordSearchComplete, selectWord } from '../model/engine'
import { WORD_SEARCH_PUZZLES, findWordSearchPuzzle } from '../model/puzzles'
import { restoreWordSearchState, serializeWordSearchState } from '../model/persistence'
import type { WordSearchCell, WordSearchPuzzle, WordSearchState } from '../model/types'
import { loadWordSearchSave } from '../save'
import { ThemeStamp } from './ThemeStamp'
import './word-search-polish.css'

type Props = { challenge?: ChallengePort<WordSearchState>; settings: AppSettings; onBack: () => void; onSaveAvailabilityChange: (hasSave: boolean) => void; onSaveFailure: () => void; onSaveRecovery: () => void }
const initialPuzzle = WORD_SEARCH_PUZZLES[0]
const sameCell = (a: WordSearchCell | null, b: WordSearchCell) => Boolean(a && a.row === b.row && a.column === b.column)

export const WordSearchScreen = ({ settings, onBack, onSaveAvailabilityChange, onSaveFailure, onSaveRecovery, challenge }: Props) => {
  const [puzzle, setPuzzle] = useState<WordSearchPuzzle>(() => findWordSearchPuzzle(challenge?.definition.contentId ?? initialPuzzle.id)!)
  const [state, setState] = useState<WordSearchState>(() => challenge?.initial() ?? createWordSearchState(initialPuzzle.id))
  const [ready, setReady] = useState(false)
  const [start, setStart] = useState<WordSearchCell | null>(null)
  const [end, setEnd] = useState<WordSearchCell | null>(null)
  const [hint, setHint] = useState<WordSearchCell | null>(null)
  const [focusedIndex, setFocusedIndex] = useState(0)
  const [message, setMessage] = useState('')
  const [showNewPuzzle, setShowNewPuzzle] = useState(false)
  const { isOpen: showRules } = useGameHelp()
  const [showCompletion, setShowCompletion] = useState(false)
  const [statistics, setStatistics] = useState<GameStatistics | null>(null)
  const [lastFound, setLastFound] = useState<string | null>(null)
  const gridRef = useRef<HTMLDivElement>(null)
  const pointerStart = useRef<WordSearchCell | null>(null)
  const pointerId = useRef<number | null>(null)
  const pointerMoved = useRef(false)
  const pointerClick = useRef(false)
  const initialContext = useRef(puzzle)
  const session = useRef<{ sessionId: string; createdAt: string } | null>(null)
  const completionRecorded = useRef(false)
  const persistenceQueue = useRef<Promise<void>>(Promise.resolve())
  const hintTimer = useRef<number | null>(null)
  const selection = start && end ? getWordPath(start, end) ?? [] : []
  const selectedCells = selection.length ? selection : start ? [start] : []
  const complete = isWordSearchComplete(puzzle, state)
  const foundCells = new Set(puzzle.words.filter(({ word }) => state.foundWords.includes(word)).flatMap(({ cells }) => cells.map(({ row, column }) => row * puzzle.grid.length + column)))
  const foundWords = puzzle.words.filter(({ word }) => state.foundWords.includes(word))

  useEffect(() => {
    let mounted = true
    void (async () => {
      const result = await (challenge ? challenge.load() : loadWordSearchSave())
      if (result.status === 'rejected') onSaveRecovery()
      const save = result.status === 'loaded' ? result.save : null
      const restored = save ? restoreWordSearchState(save.state) : null
      if (save && !restored) { await (challenge ? challenge.remove() : deleteActiveSave('word-search')); onSaveRecovery() }
      if (!mounted) return
      if (save && restored) {
        const restoredPuzzle = findWordSearchPuzzle(restored.puzzleId)
        if (restoredPuzzle) {
          setPuzzle(restoredPuzzle)
          setState(restored)
          session.current = { sessionId: save.sessionId, createdAt: save.createdAt }
          // A terminal save retained after a failed write must retry persistence.
          completionRecorded.current = false
          if (isWordSearchComplete(restoredPuzzle, restored)) setShowCompletion(true)
        }
      } else {
        session.current = { sessionId: createSessionId(), createdAt: new Date().toISOString() }
        if (!challenge) await recordGameStarted('word-search', undefined, session.current!.sessionId)
        await (challenge ? challenge.start(session.current!.sessionId, { puzzleId: initialContext.current.id }) : recordSessionStarted('word-search', session.current!.sessionId, { puzzleId: initialContext.current.id }))
      }
      if (mounted) setReady(true)
    })()
    return () => { mounted = false }
  }, [challenge, onSaveRecovery])

  useEffect(() => {
    if (!ready || !session.current) return
    const snapshot = serializeWordSearchState(state)
    const currentSession = session.current
    persistenceQueue.current = persistenceQueue.current.then(async () => {
      if (isWordSearchComplete(puzzle, snapshot)) {
        const progressionRecorded = await (challenge ? challenge.complete(currentSession.sessionId, { gameId: 'word-search', outcome: 'solved', puzzleId: snapshot.puzzleId, theme: puzzle.theme, wordsFound: snapshot.foundWords.length }) : recordSessionCompleted(currentSession.sessionId, { gameId: 'word-search', outcome: 'solved', puzzleId: snapshot.puzzleId, theme: puzzle.theme, wordsFound: snapshot.foundWords.length }))
        if (!progressionRecorded) await (challenge ? challenge.save(snapshot, currentSession) : saveActiveGame('word-search', snapshot, currentSession))
        if (!completionRecorded.current) {
          completionRecorded.current = true
          const recorded = challenge ? true : await recordGameCompleted('word-search', currentSession.sessionId, snapshot.foundWords.length, undefined, puzzle.theme)
          if (recorded && progressionRecorded) await (challenge ? challenge.remove() : deleteActiveSave('word-search'))
          onSaveAvailabilityChange(false)
        }
        return
      }
      if (await (challenge ? challenge.save(snapshot, currentSession) : saveActiveGame('word-search', snapshot, currentSession))) onSaveAvailabilityChange(true)
      else onSaveFailure()
    })
    if (challenge) challenge.track(persistenceQueue.current)
    else trackGameWrites('word-search', persistenceQueue.current)
  }, [challenge, onSaveAvailabilityChange, onSaveFailure, puzzle, ready, state])

  useEffect(() => {
    if (showRules) void readStatistics('word-search').then(setStatistics)
  }, [showRules])
  useEffect(() => () => { if (hintTimer.current !== null) window.clearTimeout(hintTimer.current) }, [])

  useCompletionSound(showCompletion, ready)

  const submitSelection = (first: WordSearchCell, last: WordSearchCell) => {
    const result = selectWord(puzzle, state, first, last)
    setStart(null); setEnd(null); setHint(null)
    if (result.result === 'invalid') setMessage('Those letters do not make a listed word. Try another selection.')
    else if (result.result === 'already-found') setMessage(`${result.word} has already been found.`)
    else {
      audio.play('word-found')
      setState(result.state)
      setLastFound(result.word ?? null)
      setMessage(result.result === 'complete' ? `Found ${result.word}. You did it.` : `Found ${result.word}.`)
      if (result.result === 'complete') setShowCompletion(true)
    }
  }

  const chooseCell = (cell: WordSearchCell) => {
    setHint(null)
    if (!start) {
      setStart(cell); setEnd(cell); setMessage(`First letter: row ${cell.row + 1}, column ${cell.column + 1}. Choose the last letter.`)
    } else submitSelection(start, cell)
  }

  const cellFromPoint = (event: PointerEvent | ReactPointerEvent<HTMLDivElement>): WordSearchCell | null => {
    const point = document.elementFromPoint(event.clientX, event.clientY)?.closest<HTMLElement>('[data-word-cell]')
    if (!point || !gridRef.current?.contains(point)) return null
    const index = Number(point.dataset.wordCell)
    return Number.isInteger(index) ? { row: Math.floor(index / puzzle.grid.length), column: index % puzzle.grid.length } : null
  }

  const pointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    const cell = cellFromPoint(event)
    if (!cell || event.button !== 0 || !event.isPrimary || pointerId.current !== null) return
    pointerStart.current = cell; pointerId.current = event.pointerId; pointerMoved.current = false
    event.currentTarget.setPointerCapture(event.pointerId)
  }
  const pointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (pointerId.current !== event.pointerId || !pointerStart.current) return
    const cell = cellFromPoint(event)
    if (cell) {
      if (!sameCell(pointerStart.current, cell)) {
        pointerMoved.current = true
      }
      if (pointerMoved.current) { setStart(pointerStart.current); setEnd(cell); setHint(null) }
    }
  }
  const pointerUp = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (pointerId.current !== event.pointerId || !pointerStart.current) return
    const first = pointerStart.current
    const last = cellFromPoint(event)
    const wasDrag = pointerMoved.current
    pointerStart.current = null; pointerId.current = null
    pointerMoved.current = false
    pointerClick.current = true
    if (!last || wasDrag && sameCell(first, last)) { setStart(null); setEnd(null); setMessage('Selection cleared.') }
    else if (wasDrag) submitSelection(first, last)
    else chooseCell(last)
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId)
    window.setTimeout(() => { pointerClick.current = false }, 0)
  }
  const cancelPointer = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (pointerId.current !== event.pointerId) return
    pointerStart.current = null; pointerId.current = null; pointerMoved.current = false
    setStart(null); setEnd(null)
  }
  const onCellClick = (cell: WordSearchCell) => {
    if (pointerClick.current) { pointerClick.current = false; return }
    chooseCell(cell)
  }

  const startNewPuzzle = (nextPuzzle: WordSearchPuzzle) => {
    if (hintTimer.current !== null) window.clearTimeout(hintTimer.current)
    setHint(null); setStart(null); setEnd(null); setLastFound(null); setFocusedIndex(0); setShowNewPuzzle(false); setShowCompletion(false)
    const nextSession = { sessionId: createSessionId(), createdAt: new Date().toISOString() }
    session.current = nextSession; completionRecorded.current = false
    setPuzzle(nextPuzzle); setState(createWordSearchState(nextPuzzle.id)); setMessage('')
    persistenceQueue.current = persistenceQueue.current.then(async () => {
      if (!challenge) await recordGameStarted('word-search', undefined, nextSession.sessionId)
      await (challenge ? challenge.start(nextSession.sessionId, { puzzleId: nextPuzzle.id }) : recordSessionStarted('word-search', nextSession.sessionId, { puzzleId: nextPuzzle.id }))
    })
  }

  const requestHint = () => {
    const cell = getWordSearchHint(puzzle, state)
    if (!cell) { setMessage('Every word has been found.'); return }
    if (hintTimer.current !== null) window.clearTimeout(hintTimer.current)
    setHint(cell); setFocusedIndex(cell.row * puzzle.grid.length + cell.column)
    setMessage(`Hint: start at row ${cell.row + 1}, column ${cell.column + 1}. The first letter is ${puzzle.grid[cell.row][cell.column]}.`)
    hintTimer.current = window.setTimeout(() => setHint(null), 4000)
  }

  const clearSelection = () => {
    const captured = pointerId.current
    pointerStart.current = null; pointerId.current = null; pointerMoved.current = false
    if (captured !== null && gridRef.current?.hasPointerCapture(captured)) gridRef.current.releasePointerCapture(captured)
    if (hintTimer.current !== null) window.clearTimeout(hintTimer.current)
    hintTimer.current = null
    setStart(null); setEnd(null); setHint(null); setMessage('Selection cleared.')
    gridRef.current?.querySelector<HTMLButtonElement>(`[data-word-cell="${focusedIndex}"]`)?.focus({ preventScroll: true })
  }

  const onCellKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>, index: number) => {
    const row = Math.floor(index / puzzle.grid.length); const column = index % puzzle.grid.length
    const offsets: Record<string, [number, number]> = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] }
    if (offsets[event.key]) {
      event.preventDefault()
      const [dr, dc] = offsets[event.key]
      const nextRow = Math.max(0, Math.min(puzzle.grid.length - 1, row + dr)); const nextColumn = Math.max(0, Math.min(puzzle.grid.length - 1, column + dc))
      const nextIndex = nextRow * puzzle.grid.length + nextColumn
      setFocusedIndex(nextIndex); gridRef.current?.querySelectorAll<HTMLButtonElement>('[data-word-cell]')[nextIndex]?.focus()
    } else if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault(); chooseCell({ row, column })
    } else if (event.key === 'Escape') { event.preventDefault(); clearSelection() }
  }

  if (!ready) return <div role="status" aria-live="polite" className="zen-game-message">Loading Word Search…</div>
  const hasProgress = !complete && state.foundWords.length > 0
  const gridLarge = settings.gamePieceScale === 'large' || settings.simpleMode
  const selectedLetters = selectedCells.map(cell => puzzle.grid[cell.row][cell.column]).join('')
  const availablePuzzles = challenge ? [puzzle] : WORD_SEARCH_PUZZLES

  return <div className="word-search-screen puzzle-workspace">
    <GameToolbar>
      <button type="button" onClick={() => setShowNewPuzzle(true)} className="zen-game-button zen-game-button--primary"><GameIcon name="new" />{challenge ? 'Replay challenge' : 'New Puzzle'}</button>
      <button type="button" onClick={requestHint} disabled={complete} className="zen-game-button"><GameIcon name="hint" />Hint</button>
    </GameToolbar>
    <div className="puzzle-sheet word-search-sheet">
    <div className="puzzle-heading"><div className="word-search-theme-heading"><ThemeStamp theme={puzzle.theme} /><h2>{puzzle.theme}</h2></div><span>{state.foundWords.length} of {puzzle.words.length} found</span></div>
    <progress className="puzzle-progress" value={state.foundWords.length} max={puzzle.words.length} aria-label="Words found" />
    <div className="word-search-layout">
      <section className="word-search-paper" aria-label={`${puzzle.theme} word search puzzle`}>
        <div ref={gridRef} role="group" aria-label={`${puzzle.theme} letter grid`} aria-describedby="word-search-instructions" className={`word-search-grid ${gridLarge ? 'word-search-grid--large' : ''}`} onPointerDown={pointerDown} onPointerMove={pointerMove} onPointerUp={pointerUp} onPointerCancel={cancelPointer} onLostPointerCapture={cancelPointer}>
          <svg className="word-search-trails" viewBox={`0 0 ${puzzle.grid.length} ${puzzle.grid.length}`} aria-hidden="true">
            {foundWords.map(({ word, cells }) => {
              const first = cells[0], last = cells[cells.length - 1]
              return <g key={word} data-found-trail={word} className={`word-search-trail word-search-trail--${puzzle.words.findIndex(item => item.word === word) % 3} ${lastFound === word ? 'word-search-trail--new' : ''}`}>
                <line className="word-search-trail-edge" x1={first.column + .5} y1={first.row + .5} x2={last.column + .5} y2={last.row + .5} />
                <line className="word-search-trail-fill" x1={first.column + .5} y1={first.row + .5} x2={last.column + .5} y2={last.row + .5} />
              </g>
            })}
            {selectedCells.length ? <g className="word-search-trail word-search-trail--active"><line className="word-search-trail-edge" x1={selectedCells[0].column + .5} y1={selectedCells[0].row + .5} x2={selectedCells[selectedCells.length - 1].column + .5} y2={selectedCells[selectedCells.length - 1].row + .5} /><line className="word-search-trail-fill" x1={selectedCells[0].column + .5} y1={selectedCells[0].row + .5} x2={selectedCells[selectedCells.length - 1].column + .5} y2={selectedCells[selectedCells.length - 1].row + .5} /></g> : null}
          </svg>
          {puzzle.grid.flatMap((row, rowIndex) => row.map((letter, columnIndex) => {
            const index = rowIndex * puzzle.grid.length + columnIndex
            const cell = { row: rowIndex, column: columnIndex }
            const selected = selectedCells.some((item) => sameCell(item, cell))
            const endpoint = sameCell(start, cell) || sameCell(end, cell)
            return <button key={index} type="button" data-word-cell={index} tabIndex={focusedIndex === index ? 0 : -1}
              aria-label={`Row ${rowIndex + 1}, column ${columnIndex + 1}, letter ${letter}${foundCells.has(index) ? `, found: ${foundWords.filter(item => item.cells.some(c => sameCell(c, cell))).map(item => item.word).join(', ')}` : ''}${selected ? ', selected' : ''}`}
              aria-pressed={selected}
              className={`word-search-cell ${foundCells.has(index) ? 'word-search-cell--found' : ''} ${selected ? 'word-search-cell--selected' : ''} ${endpoint ? 'word-search-cell--endpoint' : ''} ${sameCell(hint, cell) ? 'word-search-cell--hint' : ''}`}
              onClick={() => onCellClick(cell)} onKeyDown={(event) => onCellKeyDown(event, index)} onFocus={() => setFocusedIndex(index)}>
              <span>{letter}</span>
            </button>
          }))}
        </div>
      </section>
      <section className="word-search-words" aria-label="Words to find">
        <div className="word-search-list-heading"><h3>Words to find</h3><span>{puzzle.words.length - state.foundWords.length} remaining</span></div>
        <ul className="word-search-word-list">
          {puzzle.words.map(({ word }, index) => <li key={word} className={`word-search-trail--${index % 3} ${state.foundWords.includes(word) ? 'word-search-word--found' : ''} ${lastFound === word ? 'word-search-word--new' : ''}`}>
            <span aria-hidden="true" className="word-search-word-mark">{state.foundWords.includes(word) ? '✓' : ''}</span><span className="word-search-word-label">{word}</span><span className="sr-only">{state.foundWords.includes(word) ? 'found' : 'remaining'}</span>
          </li>)}
        </ul>
        <p id="word-search-instructions" className="word-search-instructions">Trace a word, or tap its first and last letters. Any direction.<span>Keyboard: arrows to move, Enter to select, Escape to clear.</span></p>
      </section>
    </div>
    <div className="word-search-feedback">
      {start ? <div className="word-search-selection" role="img" aria-label={`Selected letters: ${selectedLetters.split('').join(' ')}`}><span className="sr-only">Selected letters</span>{selectedLetters.split('').map((letter,index)=><span aria-hidden="true" key={index}>{letter}</span>)}</div> : null}
      {start || hint ? <button type="button" className="word-search-clear" onClick={clearSelection} aria-label={start ? 'Clear selection' : 'Dismiss hint'}>Clear</button> : null}
      <p className="puzzle-feedback" role="status" aria-live="polite" aria-atomic="true">{start && end && !sameCell(start,end) && !selection.length ? 'Use a straight row, column or diagonal.' : message || 'Trace a word to begin, or tap its first and last letters.'}</p>
    </div>
    </div>

    {showNewPuzzle ? <GameDialog title="New Word Search puzzle" description={challenge ? 'Replay the same dated puzzle. Only this attempt is replaced.' : hasProgress ? 'Starting another puzzle replaces your unfinished progress. Choose a puzzle to continue.' : 'Choose a theme and puzzle.'} onDismiss={() => setShowNewPuzzle(false)}>
      <div className="word-search-theme-choices max-h-[55vh] overflow-y-auto" role="group" aria-label="Available puzzles">
        {[...new Set(availablePuzzles.map(item=>item.theme))].map(theme=><section key={theme} className="word-search-theme-choice"><h3><ThemeStamp theme={theme} />{theme}</h3><div>{availablePuzzles.filter(item=>item.theme===theme).map(item=><button key={item.id} type="button" className="word-search-puzzle-choice" data-puzzle-id={item.id} aria-current={item.id === puzzle.id ? 'true' : undefined} onClick={() => startNewPuzzle(item)}><span className="sr-only">{item.theme} · </span>Puzzle {item.id.endsWith('1') ? '1' : '2'}{item.id === puzzle.id ? ' · Current' : ''}</button>)}</div></section>)}
      </div>
      <button type="button" onClick={() => setShowNewPuzzle(false)} className="zen-game-button">Keep current puzzle</button>
    </GameDialog> : null}
    {showRules ? <GameHelpExtras>{!settings.simpleMode && !challenge ? <section aria-label="Word Search statistics"><h3 className="font-bold">Statistics</h3>{statistics ? <p>{statistics.gamesStarted} puzzles started · {statistics.gamesCompleted} completed across {Object.keys(statistics.completionBreakdown).length} themes.</p> : <p>Statistics are stored on this device.</p>}</section> : null}</GameHelpExtras> : null}
    {complete && showCompletion && !showNewPuzzle ? <GameDialog completion title="Every word found." description={puzzle.theme}><div className="flex flex-wrap gap-3"><button type="button" onClick={() => setShowNewPuzzle(true)} className="zen-game-button">{challenge ? 'Replay challenge' : 'New Puzzle'}</button><button type="button" onClick={onBack} className="zen-game-button">{challenge ? challenge.backLabel ?? 'Back to Daily Table' : 'Back to Games'}</button></div></GameDialog> : null}
  </div>
}

