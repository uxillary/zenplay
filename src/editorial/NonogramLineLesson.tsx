import { useState } from 'react'
import type { Mark } from '../games/nonograms/model'
import { analysePracticeLine } from './logicPractice'
import './logicPractice.css'

const markName = (mark: Mark) => mark === 1 ? 'filled' : mark === 2 ? 'empty' : 'unknown'
const symbol = (mark: Mark) => mark === 1 ? '■' : mark === 2 ? '×' : '·'
export const NonogramLineLesson = () => {
  const [length, setLength] = useState(10), [clues, setClues] = useState('7')
  const [marks, setMarks] = useState<Mark[]>(Array<Mark>(10).fill(0))
  const result = analysePracticeLine(length, clues, marks)
  const filled = result.certain.filter(mark => mark === 1).length, empty = result.certain.filter(mark => mark === 2).length
  const row = (label: string, cells: readonly Mark[]) => <div className="zp-line-example"><span>{label}</span><div className="zp-practice-line zp-practice-line--read" role="group" aria-label={label} style={{ gridTemplateColumns: `repeat(${length}, minmax(0,1fr))` }}>{cells.map((mark, index) => <span key={index} data-mark={mark} aria-label={`Square ${index + 1}: ${markName(mark)}`}>{symbol(mark)}</span>)}</div></div>
  return <div className="zp-logic-practice zp-nonogram-practice" role="group" aria-label="Nonogram line practice">
    <p><strong>A 7 in ten squares.</strong> Slide the run from one end to the other. Squares 4–7 are filled in every arrangement.</p>
    <div className="zp-logic-controls">
      <label>Line length<select value={length} onChange={event => { const size = Number(event.target.value); setLength(size); setMarks(Array<Mark>(size).fill(0)); setClues(size === 5 ? '3' : '7') }}><option value={5}>5 squares</option><option value={10}>10 squares</option></select></label>
      <label>Clue numbers<input type="text" inputMode="text" value={clues} maxLength={24} onChange={event => setClues(event.target.value)} aria-describedby="zp-line-help" /></label>
    </div>
    <p id="zp-line-help">Try 7, 2 1, or 0. Each click cycles a square: unknown → filled → empty → unknown. Keyboard: Tab to a square, then Enter or Space. Scroll the editable line sideways on narrow screens.</p>
    <div className="zp-line-example"><span>Your marks</span><div className="zp-line-scroll" tabIndex={0} role="region" aria-label="Editable practice line"><div className="zp-practice-line" style={{ gridTemplateColumns: `repeat(${length}, 2.75rem)` }}>{marks.map((mark, index) => <button type="button" key={index} data-mark={mark} aria-label={`Square ${index + 1}: ${markName(mark)}. Change to ${markName(((mark + 1) % 3) as Mark)}.`} onClick={() => setMarks(previous => previous.map((value, i) => i === index ? ((value + 1) % 3) as Mark : value))}>{symbol(mark)}</button>)}</div></div></div>
    <div role="status" aria-live="polite" aria-atomic="true" className="zp-line-status">{result.error ?? (result.patterns.length ? `${result.patterns.length} possible arrangement${result.patterns.length === 1 ? '' : 's'}. ${filled} square${filled === 1 ? '' : 's'} must be filled; ${empty} must be empty. These counts include your existing marks.` : 'No arrangement fits. Recheck your clues and marks; this line is contradictory.')}</div>
    {!result.error && result.patterns.length > 0 ? <>
      {row('Earliest arrangement', marks.map((_, index): Mark => result.patterns[0] >> index & 1 ? 1 : 2))}
      {row('Latest arrangement', marks.map((_, index): Mark => result.patterns.at(-1)! >> index & 1 ? 1 : 2))}
      {row('Certain in every arrangement', result.certain)}
    </> : null}
    <p>■ filled; × empty; · unknown. The result checks <strong>every</strong> arrangement fitting this line, including your marks. It cannot check crossing lines or prove that a whole puzzle is solved.</p>
    <button type="button" className="zen-game-button" onClick={() => { setLength(10); setClues('7'); setMarks(Array<Mark>(10).fill(0)) }}>Reset line example</button>
    <p>This practice line is separate from your saved game.</p>
  </div>
}
