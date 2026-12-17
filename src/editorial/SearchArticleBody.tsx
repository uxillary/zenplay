import { gameCatalogue } from '../app/gameCatalogue'
import { searchArticles } from './searchArticles'
import { FreeCellCapacityLesson } from './FreeCellCapacityLesson'
import { SolitaireRulesSheet } from './SolitaireRulesSheet'
import { FifteenCheckLesson } from './FifteenCheckLesson'
import { findCountry } from '../games/flags/model/countries'
import { WordSearchPrintPack } from './WordSearchPrintPack'
import { SudokuPrintPack } from './SudokuPrintPack'
import { PointingPairLesson } from './PointingPairLesson'
import { NonogramLineLesson } from './NonogramLineLesson'
import { MahjongFreeLesson } from './MahjongFreeLesson'

export const SearchArticleBody = ({ id }: { id: string }) => {
  const article = searchArticles.find(article => article.id === id)
  if (!article) return null
  return <>
    <aside className="zp-answer"><p className="zp-eyebrow">The short answer</p><p>{article.answer}</p></aside>
    {article.games ? <div className="zp-game-comparison" aria-label="Choose a game">{article.games.map(id => {
      const game = gameCatalogue.find(game => game.id === id)!
      return <section key={id}><img src={game.identity.icons.apple} alt="" width="64" height="64" /><div><h2>{game.name}</h2><a href={game.target}>Play {game.name} →</a></div></section>
    })}</div> : null}
    {article.sections.map(section => <section className="zp-lesson-section" key={section.title} data-print-resource={section.lesson === 'solitaire-rules' ? true : undefined} data-word-search-print={section.lesson === 'word-search-print' ? true : undefined} data-sudoku-print={section.lesson === 'sudoku-print' ? true : undefined}>
      <h2>{section.title}</h2>
      {section.flags ? <div className="zp-flag-comparison" aria-label="Compare flag designs">{section.flags.map(id => {
        const country = findCountry(id)!
        return <figure key={id}><img src={country.flag} alt={`${country.name} flag`} width="320" height="240" loading="lazy" /><figcaption>{country.name}</figcaption></figure>
      })}</div> : null}
      {section.steps ? <ol>{section.steps.map(step => <li key={step}>{step}</li>)}</ol> : null}
      {section.diagram ? <figure className="zp-teaching-figure">
        <div className="zp-teaching-grid" style={{ gridTemplateColumns: `repeat(${section.diagram.columns}, minmax(0, 1fr))` }} role="img" aria-label={section.diagram.label}>
          {section.diagram.cells.map((cell, index) => <span key={index} aria-hidden="true" className={section.diagram!.highlight?.includes(index) ? 'zp-teaching-cell zp-teaching-cell--highlight' : 'zp-teaching-cell'}>{cell || '·'}</span>)}
        </div><figcaption>{section.diagram.caption}</figcaption>
      </figure> : null}
      {section.example ? <figure className="zp-move-example"><figcaption><strong>Worked example. </strong>{section.example}</figcaption></figure> : null}
      {section.paragraphs?.map(paragraph => <p key={paragraph}>{paragraph}</p>)}
      {section.lesson === 'freecell-capacity' ? <FreeCellCapacityLesson /> : null}
      {section.lesson === 'solitaire-rules' ? <SolitaireRulesSheet /> : null}
      {section.lesson === 'fifteen-check' ? <FifteenCheckLesson /> : null}
      {section.lesson === 'word-search-print' ? <WordSearchPrintPack /> : null}
      {section.lesson === 'sudoku-print' ? <SudokuPrintPack /> : null}
      {section.lesson === 'pointing-pair' ? <PointingPairLesson /> : null}
      {section.lesson === 'nonogram-line' ? <NonogramLineLesson /> : null}
      {section.lesson === 'mahjong-free' ? <MahjongFreeLesson /> : null}
    </section>)}
    {id === 'install-games-phone-computer' ? <p>Browser instructions: <a href="https://support.apple.com/guide/iphone/turn-a-website-into-an-app-iph42ab2f3a7/ios">Apple’s home-screen guide</a> · <a href="https://support.google.com/chrome/answer/9658361">Chrome’s web-app guide</a>.</p> : null}
    {article.references?.length ? <aside className="zp-related-reading" aria-label="Sources"><h2>Further reading</h2>{article.references.map(reference => <a key={reference.url} href={reference.url}>{reference.title} →</a>)}</aside> : null}
  </>
}
