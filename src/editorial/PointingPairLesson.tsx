import { useState } from 'react'
import { isValidPlacement } from '../games/sudoku/model/rules'
import { pointingPairExample as example } from './pointingPairExample'
import './sudokuResources.css'

export const PointingPairLesson = () => {
  const [shown, setShown] = useState(false)
  return <div className="zp-pointing-lesson" role="group" aria-label="Pointing pair worked example">
    <p><strong>Follow the 2s.</strong> In the top-middle box, only row 2, columns 5 and 6 can hold 2. These two positions are outlined. Rows and columns count from one.</p>
    <table className="zp-sudoku-resource-grid" aria-label="Complete Sudoku example. Small 2s show locally allowed candidates, not confirmed entries."><tbody>{Array.from({ length: 9 }, (_, r) => <tr key={r} data-pointing-row={r === 1 ? true : undefined}>{example.values.slice(r * 9, r * 9 + 9).map((value, c) => {
      const cell = r * 9 + c, candidate = !value && isValidPlacement(example.values, cell, example.digit)
      const pair = example.pair.includes(cell), removed = shown && example.eliminations.includes(cell)
      return <td key={c} data-pointing-pair={pair ? true : undefined} data-removed={removed ? true : undefined}><span>{value || (candidate ? <small aria-label={`${removed ? 'Remove' : 'Candidate'} 2${pair ? ', in the pointing pair' : ''}`}>2</small> : <span className="sr-only">Empty</span>)}</span></td>
    })}</tr>)}</tbody></table>
    <div className="zp-lesson-choices"><button type="button" className="zen-game-button" aria-pressed={shown} onClick={() => setShown(!shown)}>{shown ? 'Reset example' : 'Show the eliminations'}</button></div>
    <p role="status" aria-live="polite">{shown ? 'Remove the 2 notes at row 2, column 1 and row 2, column 3. The box must place its 2 somewhere on row 2, so no square outside that box on the same row can be 2. Neither outlined square is confirmed yet.' : 'Can either 2 note outside the outlined pair survive on row 2? Reveal the next deduction to check.'}</p>
    <p>This example shows candidates for one digit. An empty-looking square may have other candidates. The lesson does not inspect or change your saved game.</p>
  </div>
}
