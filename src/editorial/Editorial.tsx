import { useState, type ReactNode } from 'react'
import { gameCatalogue, type GameId } from '../app/gameCatalogue'
import type { AppNavigation } from '../app/navigation'
import { GameArtwork } from '../components/GameArtwork'
import { LanguageSelector } from '../i18n/LanguageSelector'
import { gameContent } from '../seo/publicContent'
import { articlePath, guidePath, supportingArticles } from './catalogue'
import { strategies } from './strategies'
import { searchArticles } from './searchArticles'
import { SearchArticleBody } from './SearchArticleBody'

const Heading = ({ children }: { children: ReactNode }) => <h1 data-screen-heading tabIndex={-1}>{children}</h1>
const LibraryFrame = ({ title, children }: { title?: string; children: ReactNode }) => <div className="zp-editorial">
  {title ? <nav className="zp-crumbs" aria-label="Breadcrumb"><a href="/discover/">Discover</a><span aria-hidden="true">/</span><span aria-current="page">{title}</span></nav> : null}
  {children}
  <footer className="zp-editorial-footer"><a href="/">Back to Games →</a><a href="/privacy/">Privacy notice</a><LanguageSelector /></footer>
</div>

export const DiscoveryPage = () => <LibraryFrame>
  <section className="zp-discovery-hero"><div><p className="zp-eyebrow">The games library</p><Heading>A little know-how.<br />A new way to play.</Heading><p>Learn the rules. Notice a better move. Find something you’ll enjoy.</p><a className="zp-primary-link" href={articlePath('sudoku-first-move')}>Try a Sudoku idea <span aria-hidden="true">→</span></a></div><a className="zp-feature-art" href={articlePath('sudoku-first-move')} aria-label="One square. Three checks. Find your first Sudoku move"><GameArtwork id="sudoku" /><span>One square. Three checks.<span aria-hidden="true"> ↗</span></span></a></section>
  <section aria-labelledby="learn-games"><div className="zp-section-title"><h2 id="learn-games">Pick a game. Learn by playing.</h2><span>Nine concise field guides</span></div>
    <div className="zp-guide-grid">{gameCatalogue.map(game => <a className="zp-guide-card" key={game.id} href={guidePath(game.id)}><GameArtwork id={game.id} /><div><h3>{gameContent[game.id].heading}</h3><span>Rules · examples · strategy <span aria-hidden="true">↗</span></span></div></a>)}</div>
  </section>
  <section aria-labelledby="fresh-ideas"><div className="zp-section-title"><h2 id="fresh-ideas">A fresh perspective</h2></div><div className="zp-reading-grid">{supportingArticles.slice(0, 3).map((article, index) => <a href={articlePath(article.id)} key={article.id} className="zp-reading-card"><span className="zp-reading-number" aria-hidden="true">0{index + 1}</span><h3>{article.title}</h3><p>{article.summary}</p><span>Explore <span aria-hidden="true">→</span></span></a>)}</div></section>
  <section aria-labelledby="common-questions"><div className="zp-section-title"><h2 id="common-questions">A question before you play?</h2></div><div className="zp-reading-grid">{searchArticles.map(article => <a href={articlePath(article.id)} key={article.id} className="zp-reading-card"><h3>{article.title}</h3><p>{article.summary}</p><span>Find your answer <span aria-hidden="true">→</span></span></a>)}</div></section>
</LibraryFrame>

export const AnswerCard = ({ children }: { children: ReactNode }) => <aside className="zp-answer"><p className="zp-eyebrow">The short answer</p><p>{children}</p></aside>
export const LessonSection = ({ title, children }: { title: string; children: ReactNode }) => <section className="zp-lesson-section"><h2>{title}</h2>{children}</section>

const SolitaireExample = () => <figure className="zp-move-example"><div className="zp-card-line" aria-hidden="true"><span className="zp-example-card">7♠</span><span>←</span><span className="zp-example-card zp-red-card">6♥</span><span className="zp-example-card">5♣</span></div><figcaption>A red 6 and its black 5 can move onto a black 7. Colours alternate as ranks descend.</figcaption></figure>

export const GuidePage = ({ gameId }: { gameId: GameId }) => {
  const game = gameCatalogue.find(game => game.id === gameId)!
  const content = gameContent[gameId], strategy = strategies[gameId]
  return <LibraryFrame title={content.heading}><article>
    <header className="zp-guide-hero"><div><p className="zp-eyebrow">The field guide · ZenPlay</p><Heading>How to play<br />{content.heading}.</Heading><p>{content.introduction}</p><a className="zp-primary-link" href={game.target}>Play {content.heading} →</a></div><GameArtwork id={gameId} /></header>
    <div className="zp-lesson-layout"><nav aria-label="In this guide" className="zp-contents"><a href="#quick-answer">At a glance</a><a href="#first-moves">First moves</a><a href="#rules">Rules &amp; controls</a><a href="#further">Go further</a></nav>
    <div className="zp-lesson-body"><div id="quick-answer"><AnswerCard>{strategy.answer}</AnswerCard></div>
      {gameId === 'solitaire' ? <SolitaireExample /> : null}
      <div id="first-moves"><LessonSection title="Your first few moves"><ol>{strategy.steps.map(step => <li key={step}>{step}</li>)}</ol></LessonSection></div>
      <LessonSection title="See it in a position"><p>{strategy.example}</p>{gameId === 'sudoku' ? <a href={articlePath('sudoku-first-move')}>Try the worked Sudoku example →</a> : null}</LessonSection>
      <div id="rules"><LessonSection title="Rules & controls"><div className="zp-rule-disclosures">{content.rules.map(rule => <details key={rule.heading}><summary>{rule.heading}</summary><p>{rule.text}</p></details>)}</div></LessonSection></div>
      <LessonSection title="A mistake to watch for"><p>{strategy.mistake}</p></LessonSection>
      <div id="further"><LessonSection title="Go a little further"><p>{strategy.deeper}</p></LessonSection></div>
      <aside className="zp-play-next"><div><h2>Ready for a move?</h2><p>The guide stays here whenever you need it.</p></div><a className="zp-primary-link" href={game.target}>Play {content.heading} →</a></aside>
      <nav className="zp-related-reading" aria-label="Related reading"><h2>Try another perspective</h2>{searchArticles.filter(article => article.game === gameId || article.games?.includes(gameId)).map(article => <a key={article.id} href={articlePath(article.id)}>{article.title} →</a>)}<a href={articlePath('comfortable-play')}>Make play more comfortable →</a>{content.related.map(id => <a key={id} href={guidePath(id)}>{gameContent[id].heading} guide →</a>)}<a href="/discover/">Browse the games library →</a></nav>
    </div></div>
  </article></LibraryFrame>
}

export const SudokuLesson = () => {
  const [answer, setAnswer] = useState<number | null>(null)
  const [showReason, setShowReason] = useState(false)
  return <figure className="zp-sudoku-lesson"><div className="zp-example-row" role="img" aria-label="Sudoku row: 1, 3, empty A, 4, 5, 6, 8, empty B, 9">{['1','3','A','4','5','6','8','B','9'].map((value, index) => <span className={value === 'A' || value === 'B' ? 'zp-gap' : ''} key={index}>{value}</span>)}</div>
    <figcaption>The row needs 2 and 7. Column A already contains a 7 elsewhere. Neither 2 nor 7 is excluded by A’s box; B’s column and box both allow 7. Which number belongs in A?</figcaption>
    <div className="zp-lesson-choices" role="group" aria-label="Choose the number for A">{[2,7].map(value => <button type="button" className="zen-game-button" key={value} aria-pressed={answer === value} onClick={() => setAnswer(value)}>{value}</button>)}<button type="button" className="zen-game-button" onClick={() => { setAnswer(null); setShowReason(false) }}>Reset example</button></div>
    <p role="status" aria-live="polite">{answer === 2 ? 'Yes. A is 2, so B is 7.' : answer === 7 ? 'Check column A: it already has a 7. Try the other missing number.' : 'Choose an answer, or open the explanation below.'}</p>
    <details open={showReason} onToggle={event => setShowReason(event.currentTarget.open)}><summary>Why this move works</summary><p>The missing row values are 2 and 7. Column A removes 7 as a candidate, leaving only 2. With 2 placed, the row’s remaining value is 7 for B. The stated box and column checks make both placements legal. This is a teaching fragment, not a generated full puzzle.</p></details>
  </figure>
}

const ArticleBody = ({ id }: { id: string }) => id === 'sudoku-first-move' ? <>
  <AnswerCard>Start where possibilities are few. An empty square takes the numbers missing from its row, minus those already in its column or box.</AnswerCard>
  <LessonSection title="Try one decision"><p>You do not need to solve a whole grid to learn a useful habit. This row fragment isolates a single decision; the column and box facts are supplied below.</p><SudokuLesson /></LessonSection>
  <LessonSection title="From one square to a whole grid"><ol><li>Choose a nearly full row, column or box.</li><li>Write its missing numbers in Notes, checking each square’s other two units.</li><li>Look for a square with just one candidate, or a number with just one possible square in a unit.</li><li>After placing a number, revisit the intersecting row, column and box. Your move may have created another single.</li></ol></LessonSection>
  <LessonSection title="When nothing is forced"><p>Move to a different unit rather than turning a possibility into an entry. Notes are a record of candidates, not proof. If a unit has no possible place for a missing number, revisit your earlier entries. ZenPlay’s Undo and optional Show mistakes can help you inspect them.</p><p>For a next technique, look for a naked pair: exactly two squares in one unit each limited to the same two candidates. Reserve those numbers for the pair and remove them from other squares in that unit.</p></LessonSection>
  <a className="zp-primary-link" href="/games/sudoku/">Put the idea into play →</a><a href="/guides/sudoku/">Read the complete Sudoku guide →</a>
</> : searchArticles.some(article => article.id === id) ? <SearchArticleBody id={id} /> : id === 'choosing-a-game' ? <>
  <AnswerCard>Choose the kind of attention you feel like giving: recall, deduction, spatial planning or recognition. There is no required order and no account needed to start.</AnswerCard>
  <LessonSection title="Choose by what you enjoy"><div className="zp-game-comparison">{[
    ['pairs', 'Remember a place', 'Pairs turns hidden positions into remembered matches. A small board gives you fewer locations to hold at once.'],
    ['mahjong', 'Open a path', 'Mahjong Solitaire shows you the faces, but layers and blocked sides decide what you can remove.'],
    ['sudoku', 'Explain a decision', 'Sudoku uses elimination. A move is satisfying when you can say why the number must go there.'],
    ['solitaire', 'Explore a sequence', 'Klondike mixes visible planning with hidden cards. Draw 1 and Draw 3 change how the stock becomes available.'],
    ['word-search', 'Follow a pattern', 'Word Search asks you to scan a letter field and keep a direction. Existing puzzles use English vocabulary.'],
    ['fifteen', 'Move through space', 'Fifteen turns a gap into a route for arranging numbered tiles. You work with one shared empty square.'],
    ['noughts-crosses', 'Share a short round', 'Two players can share one device. Noughts & Crosses is also called Tic-Tac-Toe.'],
    ['flags', 'Notice a detail', 'Flags Practice lets you compare designs and revisit missed answers. Begin with a region you want to learn.'],
  ].map(([id, title, text]) => <section key={id}><img src={gameCatalogue.find(game => game.id === id)!.identity.icons.apple} width="64" height="64" alt="" /><div><h3>{title}</h3><p>{text}</p><a href={guidePath(id as GameId)}>{gameContent[id as GameId].heading} guide →</a></div></section>)}</div></LessonSection>
  <LessonSection title="A quieter alternative"><p>ZenPlay’s nine games have no adverts or account requirement. That leaves room to learn a rule, change the display, or leave a game without a promotional interruption. Seven games support local resume; Flags and Noughts &amp; Crosses rounds are session-only. Offline play is available after the browser reports that ZenPlay is ready.</p><p>Choose by the experience you want rather than a promised health benefit. These are games to enjoy, not a treatment or a test of your ability.</p></LessonSection>
</> : <>
  <AnswerCard>Start with the display and controls that feel easy to use. Bigger text, contrast, quieter audio and a different input method can be chosen independently.</AnswerCard>
  <LessonSection title="Make the board easier to read"><ul><li>Open Display settings to adjust text size, high contrast and reduced motion. Simple Mode offers a quieter presentation.</li><li>In Solitaire, Simplified faces keep the rank and suit together. Large Print and High Contrast are separate choices; changing artwork does not require changing the face style.</li><li>In Mahjong, try Fit overview for the whole layout, or Large free tiles for an alternative view of selectable pieces. Use tile labels when the faces are unfamiliar.</li></ul><a href="/settings/">Open Display settings →</a></LessonSection>
  <LessonSection title="Choose an input that suits you"><p>Dragging is optional. In Solitaire, select a face-up card or valid run, then select the destination pile. In Word Search, select the first and last letters of the word. Pairs uses two separate card selections. A touch gesture is not required for every move.</p><ol><li>With a keyboard, use Tab to reach a control or card. Keep the visible focus indicator in view.</li><li>Use Enter or Space to select a focused card or control. In Solitaire, select the destination after selecting the card.</li><li>Open the game’s Help for its full keyboard controls and spoken labels. Sudoku and Word Search also support arrow-key movement inside their grids.</li></ol><p>Browser zoom is available too. On a small screen, allow scrolling rather than squeezing every object into a tiny view. If a control is uncomfortable on your device, pause and choose another game or layout.</p><p><a href="/games/solitaire/">Try tap-to-move Solitaire →</a> · <a href="/guides/word-search/">Word Search controls →</a></p></LessonSection>
  <LessonSection title="Keep the session quiet"><p>Sound effects and ambient scenes are optional, with separate volume controls. Silence remains a complete way to play. Reduce motion if movement distracts you, and take a break whenever you want; the Daily Table has no missed-day penalty.</p><p>In Settings, Hide move and time counts removes those visible counters. This display choice does not change a puzzle’s rules. Simple Mode combines Extra Large text, Large pieces, high contrast and reduced motion; switching it off returns to your individual choices.</p></LessonSection>
  <LessonSection title="Know where progress lives"><p>Supported unfinished games save on this device when browser storage is available. Clearing site data can remove local progress. An account is never required to play. If you use an optional online account, check its sync status before relying on another device. Use the local data controls to inspect or export your records before changing devices.</p></LessonSection>
</>

export const ArticlePage = ({ id }: { id: string }) => {
  const article = supportingArticles.find(article => article.id === id)!
  const related = searchArticles.find(article => article.id === id)?.related ?? ['offline-games-no-ads', 'install-games-phone-computer']
  const destination = searchArticles.find(article => article.id === id)?.destination
  return <LibraryFrame title={article.title}><article><header className="zp-article-heading"><p className="zp-eyebrow">Ideas for your next game · ZenPlay</p><Heading>{article.title}{/[.!?]$/.test(article.title) ? '' : '.'}</Heading><p>{article.summary}</p></header><div className="zp-lesson-body zp-article-body"><ArticleBody id={id} />
    <aside className="zp-play-next"><div><h2>Try it for yourself</h2><p>Free games. No adverts or account required.</p></div><a className="zp-primary-link" href={destination?.path ?? gameCatalogue.find(game => game.id === article.game)!.target}>{destination?.label ?? `Play ${gameContent[article.game].heading} →`}</a><a href="/install/">Install &amp; offline play →</a></aside>
    <nav className="zp-related-reading" aria-label="Related reading"><h2>Keep exploring</h2><a href={guidePath(article.game)}>{gameContent[article.game].heading} guide →</a>{supportingArticles.filter(other => other.id !== id && related.includes(other.id)).map(other => <a key={other.id} href={articlePath(other.id)}>{other.title} →</a>)}</nav></div></article></LibraryFrame>
}

export const EditorialPage = ({ navigation }: { navigation: AppNavigation }) => navigation.screen === 'discover' ? <DiscoveryPage /> : navigation.screen === 'guide' ? <GuidePage gameId={navigation.gameId as GameId} /> : <ArticlePage id={navigation.gameId!} />
