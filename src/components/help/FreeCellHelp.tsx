import { gameContent, gameTips } from '../../seo/publicContent'
import { Arrow, Pip, TeachingCard } from './TeachingCards'
import './solitaire-help.css'

export const FreeCellHelp = () => <section className="zp-solitaire-help zp-freecell-help" aria-labelledby="game-rules-title">
  <header><p className="zp-help-edition">FreeCell · quick start</p>
    <h2 id="game-rules-title">Make a little room</h2>
    <p>All 52 cards are face up. Build four suits from Ace to King.</p>
  </header>
  <ol className="zp-solitaire-help__steps">
    <li>
      <svg className="zp-solitaire-help__diagram" viewBox="0 0 144 108" aria-hidden="true" focusable="false">
        <TeachingCard rank="7" suit="clubs" x={4} y={9} /><Arrow />
        <rect x="89" y="9" width="50" height="70" rx="4" className="zp-help-destination" />
        <text x="114" y="50" textAnchor="middle" className="zp-help-card" fontSize="12" fill="currentColor">1 card</text>
        <text x="114" y="98" textAnchor="middle" className="zp-help-caption">Free cell</text>
      </svg>
      <div><h3><span>1</span> Park a card</h3><p>Put one exposed card in an empty free cell. Move it back when you need it.</p><small>Each of the four free cells holds just one card.</small></div>
    </li>
    <li>
      <svg className="zp-solitaire-help__diagram" viewBox="0 0 144 108" aria-hidden="true" focusable="false">
        <TeachingCard rank="7" suit="clubs" x={4} y={0} />
        <TeachingCard rank="6" suit="diamonds" x={4} y={33} /><Arrow />
        <TeachingCard rank="8" suit="hearts" x={89} y={0} />
        <rect x="89" y="33" width="50" height="70" rx="4" className="zp-help-destination" />
        <path d="m105 68 6 6 12-14" fill="none" stroke="#285542" strokeWidth="2" />
      </svg>
      <div><h3><span>2</span> Move a run</h3><p>Move the black 7 and red 6 onto a red 8. Build down in alternating colours.</p><small>With one empty free cell and no empty columns, you can move two cards together.</small></div>
    </li>
    <li>
      <svg className="zp-solitaire-help__diagram" viewBox="0 0 144 108" aria-hidden="true" focusable="false">
        <TeachingCard rank="A" suit="hearts" x={4} y={9} /><Arrow />
        <rect x="89" y="9" width="50" height="70" rx="4" className="zp-help-destination" />
        <g className="zp-help-card is-red"><Pip suit="hearts" x={102} y={30} size={24} /></g>
        <text x="114" y="98" textAnchor="middle" className="zp-help-caption">A → 2 → 3…</text>
      </svg>
      <div><h3><span>3</span> Send Aces home</h3><p>Start each foundation with its Ace. Add the 2, then the 3, in the same suit.</p><small>Keep building until each suit reaches its King.</small></div>
    </li>
  </ol>
  <aside className="zp-solitaire-help__tip"><strong>Make space first</strong><p>Any exposed card can start an empty column. Keep free cells open when you can: they give you room to move longer runs.</p></aside>
  <details className="zp-solitaire-help__rules">
    <summary>All rules &amp; keyboard controls</summary>
    <p>{gameContent.freecell.introduction}</p>
    {gameContent.freecell.rules.map(rule => <section key={rule.heading}><h3>{rule.heading}</h3><p>{rule.text}</p></section>)}
    <section><h3>Tips</h3><p>{gameTips.freecell}</p></section>
  </details>
</section>
