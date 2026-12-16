import { useState } from 'react'
import type { WordSearchPuzzle } from '../games/wordSearch/model/types'
import { printableWordSearches } from './printableWordSearches'
import './printableWordSearches.css'

const Grid = ({ puzzle, answers = false }: { puzzle: WordSearchPuzzle; answers?: boolean }) => {
  const marked = new Set(answers ? puzzle.words.flatMap(word => word.cells.map(cell => `${cell.row},${cell.column}`)) : [])
  return <table className="zp-word-sheet-grid" aria-label={`${puzzle.theme} ${answers ? 'answer' : 'puzzle'} grid, eight rows and eight columns`}><tbody>
    {puzzle.grid.map((row, r) => <tr key={r}>{row.map((letter, c) => <td key={c} data-answer={marked.has(`${r},${c}`) ? true : undefined}><span>{letter}</span></td>)}</tr>)}
  </tbody></table>
}

const PageFooter = () => <footer className="zp-word-sheet-footer"><strong>More free word finding, without adverts</strong><a href="https://playadfree.games/games/word-search/">playadfree.games/games/word-search/</a><span>Install &amp; offline help: playadfree.games/install/</span></footer>

const PuzzlePair = ({ puzzle, index }: { puzzle: WordSearchPuzzle; index: number }) => {
  const [answers, setAnswers] = useState(false)
  const answerId = `word-search-answer-${puzzle.id}`
  return <div className="zp-word-sheet-pair">
    <section className="zp-word-sheet-page" data-print-page={`${index * 2 + 1}`}>
      <header><p className="zp-eyebrow">ZenPlay · Printable Word Search</p><h3>{puzzle.theme}</h3><p>Find six words in straight lines. Look in all eight directions.</p></header>
      <Grid puzzle={puzzle} />
      <ul className="zp-word-sheet-words" aria-label={`${puzzle.theme} words to find`}>{puzzle.words.map(word => <li key={word.word}>{word.word}</li>)}</ul>
      <PageFooter />
    </section>
    <button className="zen-game-button zp-word-sheet-answer-toggle" type="button" aria-expanded={answers} aria-controls={answerId} onClick={() => setAnswers(!answers)}>{answers ? 'Hide' : 'Show'} {puzzle.theme} answers</button>
    <section className="zp-word-sheet-page zp-word-sheet-answer" data-print-page={`${index * 2 + 2}`} id={answerId} data-revealed={answers}>
      <header><p className="zp-eyebrow">ZenPlay · Answer Key</p><h3>{puzzle.theme} answers</h3><p>Rows run down; columns run across. Count from one at the top left.</p></header>
      <Grid puzzle={puzzle} answers />
      <ul className="zp-word-sheet-coordinates" aria-label={`${puzzle.theme} answer coordinates`}>{puzzle.words.map(({ word, cells }) => <li key={word}><strong>{word}</strong><span>Row {cells[0].row + 1}, col {cells[0].column + 1} → row {cells.at(-1)!.row + 1}, col {cells.at(-1)!.column + 1}</span></li>)}</ul>
      <PageFooter />
    </section>
  </div>
}

export const WordSearchPrintPack = () => <div className="zp-word-sheets" aria-label="Two printable word searches with answers">
  <div className="zp-word-sheet-tools"><button className="zen-game-button" type="button" onClick={() => window.print()}>Print puzzles and answers</button><span>Four pages · A4 or US Letter · Black and white</span></div>
  {printableWordSearches.map((puzzle, index) => <PuzzlePair puzzle={puzzle} index={index} key={puzzle.id} />)}
</div>
