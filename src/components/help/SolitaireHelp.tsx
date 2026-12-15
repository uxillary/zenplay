import { gameTips, solitaireContent } from '../../seo/publicContent'
import { Arrow, Pip, TeachingCard } from './TeachingCards'
import './solitaire-help.css'

export const SolitaireHelp = () => <section className="zp-solitaire-help" aria-labelledby="game-rules-title">
  <header><p className="zp-help-edition">Klondike · quick start</p>
    <h2 id="game-rules-title">Three moves to know</h2>
    <p>Clear the table by building four suits from Ace to King.</p>
  </header>
  <ol className="zp-solitaire-help__steps">
    <li>
      <svg className="zp-solitaire-help__diagram" viewBox="0 0 144 108" aria-hidden="true" focusable="false">
        <TeachingCard rank="7" suit="clubs" x={4} y={9} /><Arrow />
        <TeachingCard rank="8" suit="hearts" x={89} y={4} />
        <rect x="89" y="33" width="50" height="70" rx="4" className="zp-help-destination" />
        <path d="m108 60 6 6 11-13" className="zp-help-arrow" fill="none" stroke="currentColor" strokeWidth="2" />
      </svg>
      <div><h3><span>1</span> Build down</h3><p>Put the black 7 on the red 8. Alternate colours as you count down.</p><small>Only a King can start an empty column.</small></div>
    </li>
    <li>
      <svg className="zp-solitaire-help__diagram" viewBox="0 0 144 108" aria-hidden="true" focusable="false">
        <TeachingCard rank="A" suit="hearts" x={4} y={9} /><Arrow />
        <rect x="89" y="9" width="50" height="70" rx="4" className="zp-help-destination" />
        <g className="zp-help-card is-red"><Pip suit="hearts" x={102} y={30} size={24} /></g>
        <text x="114" y="98" textAnchor="middle" className="zp-help-caption">A → 2 → 3…</text>
      </svg>
      <div><h3><span>2</span> Build up</h3><p>Move any Ace to an empty foundation. Add the 2, then the 3, in the same suit.</p><small>Each suit finishes with its King.</small></div>
    </li>
    <li>
      <svg className="zp-solitaire-help__diagram" viewBox="0 0 144 108" aria-hidden="true" focusable="false">
        <rect x="4" y="9" width="50" height="70" rx="4" className="zp-help-stock" />
        <rect x="10" y="15" width="38" height="58" rx="2" className="zp-help-stock__inset" />
        <path d="m29 31 10 13-10 13-10-13Z" className="zp-help-stock__inset" />
        <Arrow /><TeachingCard rank="5" suit="diamonds" x={89} y={9} />
        <text x="29" y="98" textAnchor="middle" className="zp-help-caption">Stock</text>
        <text x="114" y="98" textAnchor="middle" className="zp-help-caption">Waste</text>
      </svg>
      <div><h3><span>3</span> Draw a card</h3><p>Tap the face-down stock to turn cards over. You can play the top waste card.</p><small>Draw 1 or Draw 3 follows your Game Options.</small></div>
    </li>
  </ol>
  <aside className="zp-solitaire-help__tip"><strong>Your first move</strong><p>Look for a move that uncovers a face-down card. Tap a card, then its destination; dragging is optional.</p></aside>
  <details className="zp-solitaire-help__rules">
    <summary>All rules &amp; keyboard controls</summary>
    <p>{solitaireContent.introduction}</p>
    {solitaireContent.rules.map(rule => <section key={rule.heading}><h3>{rule.heading}</h3><p>{rule.text}</p></section>)}
    <section><h3>Tips</h3><p>{gameTips.solitaire}</p></section>
  </details>
</section>
