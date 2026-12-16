import type { GameId } from '../app/gameCatalogue'
import './nonogram-artwork.css'

// Adapted from the ZP01 Classic Premium study. These illustrations are decorative.
export const IllustratedCard = ({ court, className = '' }: { court?: 'king' | 'queen'; className?: string }) => <div className={`zp-art-card ${className}`}>
  {court ? <img src={`/cards/english-pattern/${court}_of_${court === 'king' ? 'hearts' : 'clubs'}.svg`} alt="" width="160" height="228" />
    : <><span className="zp-art-card__rank">A<small>♠</small></span><span className="zp-art-card__pip">♠</span></>}
</div>

export const CardFan = () => <div className="zp-card-fan" aria-hidden="true">
  <IllustratedCard className="zp-fan-one" /><IllustratedCard court="king" className="zp-fan-two" /><IllustratedCard court="queen" className="zp-fan-three" />
  <span className="zp-fan-seal">♠<small>ZENPLAY</small></span>
</div>

export const GameArtwork = ({ id }: { id: GameId }) => <div className={`zp-game-art zp-game-art--${id}`} aria-hidden="true">
  {id === 'freecell' ? <div className="zp-mini-freecell"><div><i /><i /><i /><i /></div><IllustratedCard /><span>4</span></div>
    : id === 'nonograms' ? <div className="zp-mini-nonogram"><small>1 · 3 · 5</small><div>{[0,0,0,1,0,0,0,1,1,0,0,1,1,1,1,1,1,1,0,0,0,1,0,0,0].map((cell,i) => <i key={i} className={cell ? 'is-filled' : ''} />)}</div><span>PICTURE LOGIC</span></div>
    : id === 'solitaire' ? <div className="zp-mini-cards"><IllustratedCard /><IllustratedCard court="king" /></div>
    : id === 'sudoku' ? <div className="zp-mini-sudoku">{[5, 3, '', 6, '', 7, '', 2, 8].map((n, i) => <span key={i}>{n}</span>)}</div>
    : id === 'mahjong' ? <div className="zp-mini-tiles"><span>發</span><span>中</span></div>
    : id === 'pairs' ? <div className="zp-mini-pairs"><span>✿</span><span>✿</span></div>
    : id === 'word-search' ? <div className="zp-mini-words"><span>C A L M</span><span>L E A F</span><span>P L A Y</span></div>
    : id === 'fifteen' ? <div className="zp-mini-fifteen"><span>1</span><span>2</span><span>3</span><span /></div>
    : id === 'flags' ? <div className="zp-mini-flags"><img src="/flags/gb.svg" alt="" width="76" height="52" /><img src="/flags/jp.svg" alt="" width="76" height="52" /></div>
    : <div className="zp-mini-noughts"><span>×</span><span>○</span><span>○</span><span>×</span></div>}
</div>
