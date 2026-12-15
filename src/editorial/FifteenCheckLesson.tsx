import { useState } from 'react'
import { checkFifteenInput } from './fifteenCheck'
import './troubleshootingLessons.css'

const impossible = '1 2 3 4\n5 6 7 8\n9 10 11 12\n13 15 14 0'
const finish = '1 2 3 4\n5 6 7 8\n9 10 15 11\n13 14 0 12'

export const FifteenCheckLesson = () => {
  const [input, setInput] = useState(impossible)
  const result = checkFifteenInput(input)
  return <div className="zp-fifteen-check" role="group" aria-label="15 puzzle solvability checker">
    <label htmlFor="fifteen-check-input">Your board, row by row</label>
    <p id="fifteen-check-help">Enter 1–15 once each and use 0 for the gap. Spaces, commas and new lines work. This checks the standard 4 × 4 goal with the gap at bottom right.</p>
    <textarea id="fifteen-check-input" rows={4} value={input} aria-describedby="fifteen-check-help" aria-invalid={!result} onChange={event => setInput(event.target.value)} spellCheck={false} />
    {result ? <div className="zp-teaching-grid" role="img" aria-label={`Your board: ${result.tiles.map(tile => tile ?? 'gap').join(', ')}`}>
      {result.tiles.map((tile, index) => <span className={tile === null ? 'zp-teaching-cell zp-teaching-cell--highlight' : 'zp-teaching-cell'} aria-hidden="true" key={index}>{tile ?? '·'}</span>)}
    </div> : null}
    <div role="status" aria-live="polite" aria-atomic="true">
      {result ? <><p><strong>{result.solvable ? 'Solvable by legal slides.' : 'Not solvable by legal slides.'}</strong></p><p>{result.inversions} inversions + gap row {result.gapRow} from bottom = {result.inversions + result.gapRow}. The total is {result.solvable ? 'odd, as required' : 'even; the standard goal requires an odd total'}.</p></> : <p>Enter all sixteen positions: the numbers 1–15 and one 0, with no repeats.</p>}
    </div>
    <div className="zp-fifteen-check-actions"><button type="button" className="zen-game-button" onClick={() => setInput(impossible)}>Try impossible swap</button><button type="button" className="zen-game-button" onClick={() => setInput(finish)}>Try three-move finish</button></div>
    <p>This checks whether a route exists; it does not supply moves or measure difficulty. The example stays on this page and does not read or change your saved game.</p>
  </div>
}
