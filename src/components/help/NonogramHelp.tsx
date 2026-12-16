import { gameContent, gameTips } from '../../seo/publicContent'
import './solitaire-help.css'
import './nonogram-help.css'

const Row = ({ clue, cells }: { clue: string; cells: number[] }) => <svg className="zp-solitaire-help__diagram zp-nonogram-help__diagram" viewBox="0 0 180 100" aria-hidden="true" focusable="false"><text x="90" y="23" textAnchor="middle">{clue}</text>{cells.map((value, i) => <g key={i}><rect x={15 + i * 30} y="37" width="30" height="30" className={value === 1 ? 'is-filled' : ''} />{value === 2 ? <path d={`m${24 + i * 30} 46 12 12 m0-12-12 12`} /> : null}</g>)}</svg>

export const NonogramHelp = () => <section className="zp-solitaire-help" aria-labelledby="game-rules-title">
  <header><p className="zp-help-edition">Nonograms · quick start</p><h2 id="game-rules-title">Numbers become a picture</h2><p>Read across each row and down each column. Each number is a run of filled squares.</p></header>
  <ol className="zp-solitaire-help__steps">
    <li><Row clue="3" cells={[0, 1, 1, 1, 0]} /><div><h3><span>1</span> Fill a run</h3><p>A 3 means three filled squares touching. Its position must also fit the column clues.</p><small>Choose Fill, then tap a square.</small></div></li>
    <li><Row clue="1  1" cells={[1, 2, 1, 0, 0]} /><div><h3><span>2</span> Leave a gap</h3><p>1 1 means two separate single squares. Leave at least one empty square between runs.</p><small>Mark empty adds a cross; Erase clears a mark.</small></div></li>
    <li><Row clue="3  1" cells={[1, 1, 1, 2, 1]} /><div><h3><span>3</span> Find a sure line</h3><p>3 1 fills this five-square row exactly: three, a gap, then one. Use these marks to read the crossing columns.</p><small>Start with the small 5 × 5 pictures.</small></div></li>
  </ol>
  <aside className="zp-solitaire-help__tip"><strong>A gentle nudge</strong><p>Hint reveals one square. Check spots marks that conflict with the clues. Finish every filled square to reveal the picture; empty crosses are optional.</p></aside>
  <details className="zp-solitaire-help__rules"><summary>All rules &amp; keyboard controls</summary><p>{gameContent.nonograms.introduction}</p>{gameContent.nonograms.rules.map(rule => <section key={rule.heading}><h3>{rule.heading}</h3><p>{rule.text}</p></section>)}<section><h3>Tips</h3><p>{gameTips.nonograms}</p></section></details>
</section>
