import { useState } from 'react'
import type { SudokuPuzzle } from '../games/sudoku/model/types'
import { printableSudoku } from './printableSudoku'
import './sudokuResources.css'

const Sheet = ({ puzzle, answer = false, page }: { puzzle: SudokuPuzzle; answer?: boolean; page: number }) => {
  const level = puzzle.difficulty === 'easy' ? 'Easy' : 'Medium'
  const values = answer ? puzzle.solution : puzzle.givens
  return <section className="zp-sudoku-sheet-page" data-print-page={page}>
    <header><p className="zp-eyebrow">ZenPlay · Printable Sudoku</p><h3>{level} Sudoku{answer ? ' answers' : ''}</h3><p>Use 1–9 once in each row, column and 3 × 3 box.</p></header>
    <table className="zp-sudoku-resource-grid" aria-label={`${level} Sudoku ${answer ? 'solution' : 'puzzle'}, nine rows and nine columns`}><tbody>{Array.from({ length: 9 }, (_, r) => <tr key={r}>{values.slice(r * 9, r * 9 + 9).map((value, c) => <td key={c} data-given={puzzle.givens[r * 9 + c] !== 0 ? true : undefined}><span>{value || <span className="sr-only">Empty</span>}</span></td>)}</tr>)}</tbody></table>
    <p className="zp-sudoku-sheet-note">{answer ? 'Bold numbers were given on the puzzle page.' : 'Keep the printed clues. Use pencil for notes and confirmed entries.'}</p>
    <footer><strong>Try free Sudoku, without adverts</strong><a href="https://playadfree.games/games/sudoku/">playadfree.games/games/sudoku/</a><span>Install &amp; offline help: playadfree.games/install/</span><small>Print edition {puzzle.id} · Page {page} of 4</small></footer>
  </section>
}

const PrintPair = ({ puzzle, index }: { puzzle: SudokuPuzzle; index: number }) => {
  const [shown, setShown] = useState(false)
  const level = puzzle.difficulty === 'easy' ? 'Easy' : 'Medium'
  const answerId = `sudoku-print-answer-${puzzle.id}`
  return <div className="zp-sudoku-sheet-pair">
    <Sheet puzzle={puzzle} page={index * 2 + 1} />
    <button className="zen-game-button zp-sudoku-answer-toggle" type="button" aria-expanded={shown} aria-controls={answerId} onClick={() => setShown(!shown)}>{shown ? 'Hide' : 'Show'} {level} answers</button>
    <div id={answerId} className="zp-sudoku-sheet-answer" data-revealed={shown}><Sheet puzzle={puzzle} answer page={index * 2 + 2} /></div>
  </div>
}

export const SudokuPrintPack = () => <div className="zp-sudoku-sheets" aria-label="Two printable Sudoku puzzles and answers">
  <div className="zp-sudoku-print-tools"><button type="button" className="zen-game-button" onClick={() => window.print()}>Print Sudoku and answers</button><span>Four pages · A4 or US Letter · Black and white</span></div>
  {printableSudoku.map((puzzle, index) => <PrintPair puzzle={puzzle} index={index} key={puzzle.id} />)}
</div>
