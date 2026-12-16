import { useEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent } from 'react'
import type { AppSettings } from '../../lib/settings'
import { GameDialog } from '../../components/GameDialog'
import { GameHelpExtras } from '../../components/GameHelpExtras'
import { GameIcon } from '../../components/GameIcon'
import { createSessionId, deleteActiveSave, saveActiveGame } from '../../persistence/gameSave'
import { trackGameWrites } from '../../persistence/pendingWrites'
import { readStatistics, recordGameStarted, recordGameCompleted } from '../../persistence/statistics'
import type { GameStatistics } from '../../persistence/types'
import { recordSessionStarted, recordSessionCompleted } from '../../progression/service'
import { useCompletionSound } from '../../audio/useCompletionSound'
import { loadNonogramSave } from './save'
import { NONOGRAM_PUZZLES, createNonogramState, findNonogramPuzzle, isNonogramSolved, markNonogramCell, undoNonogram, hintNonogram, nonogramLineStates, type Mark, type NonogramPuzzle } from './model'
import './nonograms.css'

type Props = { settings: AppSettings; onBack: () => void; onSaveAvailabilityChange: (hasSave: boolean) => void; onSaveFailure: () => void; onSaveRecovery: () => void }
const counted = (count: number, label: string) => `${count} ${label}${count === 1 ? '' : 's'}`
const pictureNumber = (puzzle: NonogramPuzzle) => NONOGRAM_PUZZLES.filter(item => item.size === puzzle.size).findIndex(item => item.id === puzzle.id) + 1
const PicturePreview = ({ puzzle }: { puzzle: NonogramPuzzle }) => <div className="np-reveal" style={{ gridTemplateColumns: `repeat(${puzzle.size},1fr)` }} aria-hidden="true">{puzzle.solution.map((filled, index) => <span key={index} className={filled ? 'is-filled' : ''} />)}</div>

export const NonogramsScreen = ({ settings, onBack, onSaveAvailabilityChange, onSaveFailure, onSaveRecovery }: Props) => {
  const [state, setState] = useState(createNonogramState)
  const [ready, setReady] = useState(false), [blocked, setBlocked] = useState(false)
  const [mode, setMode] = useState<Mark>(1), [selected, setSelected] = useState(0)
  const [picker, setPicker] = useState(false), [pending, setPending] = useState<string | null>(null)
  const [showComplete, setShowComplete] = useState(false), [checked, setChecked] = useState(false)
  const [message, setMessage] = useState('Fill a square, or mark one empty. The clues describe groups of filled squares.')
  const [statistics, setStatistics] = useState<GameStatistics | null>(null)
  const [panning, setPanning] = useState(false)
  const board = useRef<HTMLDivElement>(null), viewport = useRef<HTMLDivElement>(null)
  const session = useRef<{ sessionId: string; createdAt: string } | null>(null)
  const writes = useRef<Promise<void>>(Promise.resolve())
  const puzzle = findNonogramPuzzle(state.puzzleId)!
  const complete = isNonogramSolved(state)
  const lines = useMemo(() => nonogramLineStates(state), [state])
  useCompletionSound(complete, ready)

  useEffect(() => {
    let active = true
    void (async () => {
      const result = await loadNonogramSave()
      if (!active) return
      setStatistics(await readStatistics('nonograms'))
      if (!active) return
      if (result.status === 'blocked') { setBlocked(true); onSaveRecovery(); return }
      if (result.status === 'loaded') {
        session.current = { sessionId: result.save.sessionId, createdAt: result.save.createdAt }
        setState(result.save.state); setMessage('Your saved picture is ready to continue.')
        if (isNonogramSolved(result.save.state)) setShowComplete(true)
      } else {
        session.current = { sessionId: createSessionId(), createdAt: new Date().toISOString() }
        await recordGameStarted('nonograms', undefined, session.current.sessionId)
        await recordSessionStarted('nonograms', session.current.sessionId, { puzzleId: state.puzzleId })
      }
      if (active) setReady(true)
    })()
    return () => { active = false }
    // The initial state is only used when no saved picture exists.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [onSaveRecovery])

  useEffect(() => {
    if (!ready || !session.current || blocked) return
    const current = session.current
    writes.current = writes.current.then(async () => {
      if (!await saveActiveGame('nonograms', state, current)) { onSaveFailure(); return }
      if (isNonogramSolved(state)) {
        const item = findNonogramPuzzle(state.puzzleId)!
        const recorded = await recordGameCompleted('nonograms', current.sessionId, state.moves, undefined, item.id)
        const progressed = await recordSessionCompleted(current.sessionId, { gameId: 'nonograms', outcome: 'solved', puzzleId: item.id, size: item.size, moves: state.moves, hintsUsed: state.hintsUsed })
        if (!recorded || !progressed || !await deleteActiveSave('nonograms')) { onSaveFailure(); return }
        onSaveAvailabilityChange(false); setStatistics(await readStatistics('nonograms'))
      } else onSaveAvailabilityChange(true)
    }).catch(onSaveFailure)
    trackGameWrites('nonograms', writes.current)
  }, [ready, blocked, state, onSaveAvailabilityChange, onSaveFailure])

  useEffect(() => {
    if (!ready || !viewport.current || !board.current) return
    const update = () => setPanning(!!viewport.current && viewport.current.scrollWidth > viewport.current.clientWidth + 1)
    const observer = new ResizeObserver(update)
    observer.observe(viewport.current); observer.observe(board.current); update()
    return () => observer.disconnect()
  }, [ready, state.puzzleId])

  const begin = async (id: string) => {
    setReady(false); setPicker(false); setPending(null)
    await writes.current
    if (blocked && !await deleteActiveSave('nonograms')) { onSaveFailure(); return }
    const next = createNonogramState(id)
    session.current = { sessionId: createSessionId(), createdAt: new Date().toISOString() }
    await recordGameStarted('nonograms', undefined, session.current.sessionId)
    await recordSessionStarted('nonograms', session.current.sessionId, { puzzleId: id })
    setState(next); setSelected(0); setMode(1); setChecked(false); setBlocked(false); setShowComplete(false)
    setMessage('A new picture. Start with a row or column whose clues leave little room.'); setReady(true)
  }
  const choose = (id: string) => { setPicker(false); if (blocked || state.moves > 0 && !complete) setPending(id); else void begin(id) }
  const mark = (index: number, requested = mode) => {
    if (!ready || complete) return
    const value = requested !== 0 && state.cells[index] === requested ? 0 : requested
    const next = markNonogramCell(state, index, value)
    setState(next); setChecked(false)
    setMessage(`${value === 1 ? 'Filled' : value === 2 ? 'Marked empty' : 'Cleared'} row ${Math.floor(index / puzzle.size) + 1}, column ${index % puzzle.size + 1}.`)
    if (isNonogramSolved(next)) { setMessage('Picture solved. Every filled square is in place.'); setShowComplete(true) }
  }
  const moveFocus = (index: number) => { setSelected(index); board.current?.querySelector<HTMLButtonElement>(`[data-nonogram-cell="${index}"]`)?.focus() }
  const keyboard = (event: KeyboardEvent, index: number) => {
    const row = Math.floor(index / puzzle.size), column = index % puzzle.size
    const target = event.key === 'ArrowLeft' ? row * puzzle.size + Math.max(0, column - 1) : event.key === 'ArrowRight' ? row * puzzle.size + Math.min(puzzle.size - 1, column + 1)
      : event.key === 'ArrowUp' ? Math.max(0, row - 1) * puzzle.size + column : event.key === 'ArrowDown' ? Math.min(puzzle.size - 1, row + 1) * puzzle.size + column : null
    if (target !== null) { event.preventDefault(); moveFocus(target) }
    else if (event.key.toLowerCase() === 'x') { event.preventDefault(); mark(index, 2) }
    else if (event.key === 'Backspace' || event.key === 'Delete') { event.preventDefault(); mark(index, 0) }
  }
  const hint = () => {
    const next = hintNonogram(state)
    if (next.index === null) return
    setState(next.state); setChecked(false); moveFocus(next.index)
    setMessage(`Hint: row ${Math.floor(next.index / puzzle.size) + 1}, column ${next.index % puzzle.size + 1} is ${next.state.cells[next.index] === 1 ? 'filled' : 'empty'}.`)
    if (isNonogramSolved(next.state)) setShowComplete(true)
  }
  const check = () => {
    setChecked(true)
    const conflicts = [...lines.rows, ...lines.columns].filter(line => line.conflict).length
    setMessage(conflicts ? `${conflicts} ${conflicts === 1 ? 'line does' : 'lines do'} not fit the clues. Look for the ! marks.` : 'No conflicts in your current marks. Keep going; this does not reveal the answer.')
  }
  const knownName = complete || Boolean(statistics?.completionBreakdown[puzzle.id])
  const cellSize = settings.gamePieceScale === 'large' || settings.simpleMode ? 52 : 46
  const style = { '--np-size': puzzle.size, '--np-cell': `${cellSize}px`, '--np-clue-width': `${Math.max(44, Math.max(...puzzle.rows.map(clues => clues.length)) * 17 + 16)}px`, '--np-clue-height': `${Math.max(...puzzle.columns.map(clues => clues.length)) * 20 + 24}px` } as CSSProperties
  return <div className="np-screen">
    {blocked ? <section className="np-blocked"><h2 data-screen-heading tabIndex={-1}>Your saved picture is kept</h2><p>It uses an unknown or newer format. Choose a new picture only if you want to replace this Nonograms save.</p><button type="button" className="zen-game-button" onClick={() => setPicker(true)}>Choose a new picture</button><button type="button" className="zen-game-button" onClick={onBack}>Back to Games</button></section> : <>
      <header className="np-heading"><div><p className="np-edition">A picture, one square at a time</p><h2>{knownName ? puzzle.name : `${puzzle.size === 5 ? 'Small' : 'Larger'} picture ${pictureNumber(puzzle)}`}</h2></div><span>{puzzle.size} × {puzzle.size}<small>{counted(state.moves, 'move')}{state.hintsUsed ? ` · ${counted(state.hintsUsed, 'hint')}` : ''}</small></span></header>
      <div className="np-toolbar" role="group" aria-label="Picture actions"><button type="button" className="zen-game-button" onClick={() => setPicker(true)} disabled={!ready}>New picture</button><button type="button" className="zen-game-button" onClick={() => { setState(undoNonogram(state)); setChecked(false); setMessage('Undid the last mark.') }} disabled={!ready || complete || !state.history.length}><GameIcon name="undo" />Undo</button><button type="button" className="zen-game-button" onClick={hint} disabled={!ready || complete}><GameIcon name="hint" />Hint</button><button type="button" className="zen-game-button" onClick={check} disabled={!ready || complete}>Check</button></div>
      <div className="np-modes" role="group" aria-label="Square marking tool">{([{ value: 1, label: 'Fill', symbol: '■' }, { value: 2, label: 'Mark empty', symbol: '×' }, { value: 0, label: 'Erase', symbol: '□' }] as const).map(tool => <button key={tool.value} type="button" aria-pressed={mode === tool.value} onClick={() => setMode(tool.value)}><span aria-hidden="true">{tool.symbol}</span>{tool.label}</button>)}</div>
      <p className="np-instruction">{mode === 1 ? 'Fill a square that belongs in the picture.' : mode === 2 ? 'Mark a square you know should stay empty.' : 'Clear a mark to leave the square undecided.'}</p>
      <div className="np-scroll" ref={viewport} role="region" aria-label="Picture grid and clues" tabIndex={panning ? 0 : -1}>
        <div className="np-board" ref={board} style={style} role="grid" aria-label={`${puzzle.size} by ${puzzle.size} Nonogram`} aria-rowcount={puzzle.size + 1} aria-colcount={puzzle.size + 1}>
          <div className="np-row np-column-headings" role="row"><div className="np-corner" role="columnheader" aria-label="Clues describe filled runs"><span aria-hidden="true">↓<br />→</span></div>{puzzle.columns.map((clues, column) => <div key={column} role="columnheader" className={`np-clue np-column${lines.columns[column].complete ? ' is-complete' : ''}${checked && lines.columns[column].conflict ? ' is-conflict' : ''}`} aria-label={`Column ${column + 1}: ${clues.join(', ')}${checked && lines.columns[column].conflict ? ', conflicts with your marks' : ''}`}><span className="np-clue-state" aria-hidden="true">{checked && lines.columns[column].conflict ? '!' : lines.columns[column].complete ? '✓' : ''}</span>{clues.map((number, i) => <span key={i} aria-hidden="true">{number}</span>)}</div>)}</div>
          {puzzle.rows.map((clues, row) => <div key={row} role="row" className={`np-row${row % 5 === 4 ? ' np-block-row' : ''}`}><div role="rowheader" className={`np-clue np-row-clue${lines.rows[row].complete ? ' is-complete' : ''}${checked && lines.rows[row].conflict ? ' is-conflict' : ''}`} aria-label={`Row ${row + 1}: ${clues.join(', ')}${checked && lines.rows[row].conflict ? ', conflicts with your marks' : ''}`}>{clues.map((number, i) => <span key={i} aria-hidden="true">{number}</span>)}<span className="np-clue-state" aria-hidden="true">{checked && lines.rows[row].conflict ? '!' : lines.rows[row].complete ? '✓' : ''}</span></div>
            {Array.from({ length: puzzle.size }, (_, column) => { const index = row * puzzle.size + column, value = state.cells[index]; return <div role="gridcell" aria-selected={selected === index} key={column} className={`np-cell-wrap${column % 5 === 4 ? ' np-block-column' : ''}`}><button type="button" data-nonogram-cell={index} className={`np-cell np-cell--${value}`} tabIndex={selected === index ? 0 : -1} disabled={!ready || complete} onFocus={() => setSelected(index)} onKeyDown={event => keyboard(event, index)} onClick={() => mark(index)} aria-label={`Row ${row + 1}, column ${column + 1}, ${value === 1 ? 'filled' : value === 2 ? 'marked empty' : 'unknown'}`} aria-pressed={value === 1}><span aria-hidden="true">{value === 2 ? '×' : ''}</span></button></div> })}
          </div>)}
        </div>
      </div>
      {panning ? <p className="np-pan-hint">Scroll across the picture. Row clues stay beside the grid.</p> : null}
      <p className="np-feedback" role="status" aria-live="polite">{ready ? message : 'Opening your picture…'}</p>
      <details className="np-quick-help"><summary>A quick example</summary><p><strong>3</strong> means three filled squares together. <strong>1 1</strong> means two single squares with at least one empty square between them. Use the Help button for illustrated rules.</p><p>Arrow keys move between squares. Enter or Space uses the selected tool; X marks empty; Delete clears a mark. Empty crosses are optional for finishing.</p></details>
    </>}
    <GameHelpExtras><section><h3>Nonograms played</h3><p>{statistics?.gamesCompleted ?? 0} pictures finished. Hint reveals one square; Check only compares your marks with the clues.</p></section></GameHelpExtras>
    {picker ? <GameDialog title="Choose a picture" onDismiss={() => setPicker(false)} focusHeading returnFocusSelector=".np-toolbar button:first-child"><div className="np-picker">{([5, 10] as const).map(size => <section key={size}><h3>{size === 5 ? 'Small pictures · 5 × 5' : 'Larger pictures · 10 × 10'}</h3><div>{NONOGRAM_PUZZLES.filter(item => item.size === size).map(item => { const finished = Boolean(statistics?.completionBreakdown[item.id]) || complete && item.id === puzzle.id; return <button key={item.id} type="button" data-nonogram-puzzle={item.id} className="zen-game-button" onClick={() => choose(item.id)}>{finished ? <PicturePreview puzzle={item} /> : <span className="np-unknown-picture" aria-hidden="true">{size}×{size}</span>}<strong>{finished ? item.name : `Picture ${pictureNumber(item)}`}</strong><small>{finished ? '✓ Finished' : 'Reveal the picture'}</small></button> })}</div></section>)}</div><button type="button" className="zen-game-button" onClick={() => setPicker(false)}>Keep current picture</button></GameDialog> : null}
    {pending ? <GameDialog title={blocked ? 'Replace this saved picture?' : 'Start a new picture?'} description="This replaces your unfinished Nonograms picture. Your other games and completed-picture records stay." onDismiss={() => setPending(null)}><button type="button" className="zen-game-button" onClick={() => setPending(null)}>Keep current picture</button><button type="button" className="zen-game-button zen-game-button--primary" onClick={() => void begin(pending)}>Start picture</button></GameDialog> : null}
    {showComplete && complete ? <GameDialog completion title={`${puzzle.name} revealed`} description="Every filled square is in place." onDismiss={() => setShowComplete(false)}><PicturePreview puzzle={puzzle} /><p>{counted(state.moves, 'move')} · {counted(state.hintsUsed, 'hint')}</p><div className="flex flex-wrap gap-3"><button type="button" className="zen-game-button zen-game-button--primary" onClick={() => { setShowComplete(false); setPicker(true) }}>Choose another picture</button><button type="button" className="zen-game-button" onClick={() => setShowComplete(false)}>Keep looking</button><button type="button" className="zen-game-button" onClick={onBack}>Back to Games</button></div></GameDialog> : null}
  </div>
}
