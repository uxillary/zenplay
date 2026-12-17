import { GameArtwork } from '../components/GameArtwork'
import { articlePath } from './catalogue'
import { searchArticles, type SearchArticle } from './searchArticles'
import './discovery.css'

const topicFor = (article: SearchArticle) => {
  if (article.id.startsWith('printable-') || article.id === 'solitaire-rules-cheat-sheet') return 'print'
  if (['offline-games-no-ads', 'install-games-phone-computer', 'browser-game-saves'].includes(article.id)) return 'everyday'
  if (['solitaire', 'freecell', 'pairs'].includes(article.game)) return 'cards'
  if (article.game === 'sudoku' && article.id !== 'daily-puzzle-games') return 'sudoku'
  return 'puzzles'
}

const topics = [
  { id: 'cards', title: 'At the card table', description: 'A better move, a little more space.', label: 'Cards & memory', game: 'solitaire' },
  { id: 'sudoku', title: 'One number at a time', description: 'Small clues. Satisfying discoveries.', label: 'Sudoku', game: 'sudoku' },
  { id: 'puzzles', title: 'Look a little closer', description: 'Words, tiles, flags and fresh challenges.', label: 'More puzzles', game: 'word-search' },
  { id: 'print', title: 'A moment on paper', description: 'Puzzles and a handy rules reference.', label: 'Print & keep' },
  { id: 'everyday', title: 'Take your games along', description: 'Offline play, installation and saves.', label: 'Everyday play' },
] as const

const PaperArtwork = ({ offline = false }: { offline?: boolean }) => <svg className="zp-discover-drawing" viewBox="0 0 280 180" fill="none" aria-hidden="true">
  <circle cx="150" cy="92" r="72" fill="currentColor" opacity=".07" />
  {offline ? <>
    <rect x="82" y="23" width="92" height="136" rx="13" fill="var(--zp-brand-panel)" stroke="currentColor" strokeWidth="3" transform="rotate(-9 128 91)" />
    <rect x="99" y="43" width="58" height="80" rx="4" fill="currentColor" opacity=".09" transform="rotate(-9 128 91)" />
    <path d="m108 86 12 12 25-30" stroke="currentColor" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M121 141h13" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    <circle cx="189" cy="119" r="28" fill="var(--zp-brand-panel)" stroke="currentColor" strokeWidth="2" />
    <path d="M179 119h20m-10-10v20" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
  </> : <>
    <rect x="78" y="22" width="110" height="138" rx="5" fill="currentColor" opacity=".13" transform="rotate(-12 133 91)" />
    <rect x="91" y="18" width="110" height="138" rx="5" fill="var(--zp-brand-panel)" stroke="currentColor" strokeWidth="2" transform="rotate(7 146 87)" />
    <g transform="rotate(7 146 87)" stroke="currentColor"><path d="M110 40h56" strokeWidth="4" /><path d="M110 57h72v72h-72zM134 57v72m24-72v72m-48-48h72m-72 24h72" strokeWidth="1.5" /><path d="m174 144 35-69 7 4-35 69-7 5z" fill="var(--zp-brand-gold)" strokeWidth="2" /></g>
  </>}
</svg>

export const DiscoveryTopics = () => <section className="zp-discover-topics" aria-labelledby="common-questions">
  <div className="zp-section-title"><div><p className="zp-eyebrow">Follow your curiosity</p><h2 id="common-questions">A question before you play?</h2></div><span>{searchArticles.length} ideas, grouped for you</span></div>
  <div className="zp-discover-shelves">{topics.map(topic => {
    const articles = searchArticles.filter(article => topicFor(article) === topic.id)
    const link = (article: SearchArticle) => <a className="zp-discover-story" href={articlePath(article.id)} key={article.id}><span>{article.title}</span><span aria-hidden="true">↗</span></a>
    return <section className={`zp-discover-shelf zp-discover-shelf--${topic.id}`} key={topic.id} aria-labelledby={`discover-${topic.id}`}>
      <header><div><p className="zp-eyebrow">{topic.label}</p><h3 id={`discover-${topic.id}`}>{topic.title}</h3><p>{topic.description}</p></div>{'game' in topic ? <GameArtwork id={topic.game} /> : <PaperArtwork offline={topic.id === 'everyday'} />}</header>
      <div className="zp-discover-stories">{articles.slice(0, 2).map(link)}{articles.length > 2 ? <details><summary>More to explore<span>+{articles.length - 2}</span></summary><div>{articles.slice(2).map(link)}</div></details> : null}</div>
    </section>
  })}</div>
</section>
