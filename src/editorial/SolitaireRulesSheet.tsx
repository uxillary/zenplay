import { solitaireQuickRules } from './solitaireQuickRules'
import './rulesSheet.css'

export const SolitaireRulesSheet = () => <div className="zp-rule-sheet" aria-label="Printable Klondike Solitaire rules">
  <div className="zp-rule-sheet-tools"><button type="button" className="zen-game-button" onClick={() => window.print()}>Print rules</button><span>Use your browser’s Save as PDF option if available.</span></div>
  <header><p className="zp-eyebrow">ZenPlay · Keep beside your game</p><h3>Klondike Solitaire<br />Quick rules</h3><p>One player · One standard deck · Draw 1 or Draw 3</p></header>
  <div className="zp-rule-sheet-grid">{solitaireQuickRules.map(rule => <section key={rule.heading}><h4>{rule.heading}</h4><p>{rule.text}</p></section>)}</div>
  <footer><strong>Try a free game, without adverts</strong><a href="https://playadfree.games/games/solitaire/">playadfree.games/games/solitaire/</a><p>In ZenPlay, select a card and then its destination; dragging is optional. Installation and offline help: playadfree.games/install/</p><small>Original ZenPlay reference. Stock/redeal note describes ZenPlay; other Klondike versions may differ. This is not a guaranteed winning method.</small></footer>
</div>
