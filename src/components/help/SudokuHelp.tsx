import { useLocale } from '../../i18n/localeContext'
import { gameContent, gameTips } from '../../seo/publicContent'
import './solitaire-help.css'
import './sudoku-help.css'

// One box from a Sudoku, not a smaller playable puzzle. Text explains each diagram.
const ExampleBox = ({ conflict = false }: { conflict?: boolean }) => <g>
  {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((value, index) => {
    const x = 30 + index % 3 * 28
    const y = 5 + Math.floor(index / 3) * 28
    const marked = conflict ? index === 0 || index === 4 : index === 4
    return <g key={index} className={`zp-sudoku-help__cell${marked ? conflict ? ' is-conflict' : ' is-answer' : ''}`}>
      <rect x={x} y={y} width="28" height="28" />
      <text x={x + 14} y={y + 19} textAnchor="middle">{conflict && index === 0 ? 5 : value}</text>
      {conflict && marked ? <path d={`M${x + 8} ${y + 23}h12`} /> : null}
    </g>
  })}
  <rect x="30" y="5" width="84" height="84" className="zp-sudoku-help__box-edge" />
</g>

export const SudokuHelp = () => { const { t } = useLocale(); return <section className="zp-solitaire-help zp-sudoku-help" aria-labelledby="game-rules-title">
  <header><p className="zp-help-edition">{t("Sudoku · quick start")}</p>
    <h2 id="game-rules-title">{t("One square at a time")}</h2>
    <p>{t("Fill the 9 × 9 grid. Every row, column and 3 × 3 box needs 1–9 once.")}</p>
  </header>
  <ol className="zp-solitaire-help__steps">
    <li>
      <svg className="zp-solitaire-help__diagram" viewBox="0 0 144 108" aria-hidden="true" focusable="false">
        <ExampleBox />
        <text x="72" y="105" textAnchor="middle" className="zp-help-caption">{t("One 3 × 3 box")}</text>
      </svg>
      <div><h3><span>1</span> {t("Check three ways")}</h3><p>{t("Check the row, column and box. The highlighted 5 completes this box.")}</p><small>{t("Select an empty square, then choose a number.")}</small></div>
    </li>
    <li>
      <svg className="zp-solitaire-help__diagram" viewBox="0 0 144 108" aria-hidden="true" focusable="false">
        <g className="zp-sudoku-help__cell is-note">
          <rect x="42" y="14" width="60" height="66" rx="3" />
          {[2, 5, 8].map((value, index) => <text key={value} x="72" y={30 + index * 20} textAnchor="middle">{value}</text>)}
        </g>
        <path d="m19 44 14-14 5 5-14 14-7 2Z m12-19 5 5" className="zp-sudoku-help__pencil" />
        <text x="72" y="102" textAnchor="middle" className="zp-help-caption">{t("Possibilities, in pencil")}</text>
      </svg>
      <div><h3><span>2</span> {t("Keep possibilities")}</h3><p>{t("Turn Notes on to pencil in possibilities, such as 2, 5 or 8. Notes leave the square unsolved.")}</p><small>{t("Turn Notes off to enter a full-size number.")}</small></div>
    </li>
    <li>
      <svg className="zp-solitaire-help__diagram" viewBox="0 0 144 108" aria-hidden="true" focusable="false">
        <ExampleBox conflict />
        <text x="72" y="105" textAnchor="middle" className="zp-help-caption">{t("Two 5s in one box")}</text>
      </svg>
      <div><h3><span>3</span> {t("Spot a conflict")}</h3><p>{t("Two 5s in the same box break the rule. Turn Mistakes on to highlight incorrect entries.")}</p><small>{t("An entry can also be wrong without creating a duplicate.")}</small></div>
    </li>
  </ol>
  <aside className="zp-solitaire-help__tip"><strong>{t("A gentle nudge")}</strong><p>{t("Look for a row, column or box with only a few gaps. Hint fills an unsolved square; Undo takes back your last change.")}</p></aside>
  <details className="zp-solitaire-help__rules">
    <summary>{t("All rules & keyboard controls")}</summary>
    <p>{t(gameContent.sudoku.introduction)}</p>
    {gameContent.sudoku.rules.map(rule => <section key={t(rule.heading)}><h3>{rule.heading}</h3><p>{t(rule.text)}</p></section>)}
    <section><h3>{t("Tips")}</h3><p>{t(gameTips.sudoku)}</p></section>
  </details>
</section>
}
