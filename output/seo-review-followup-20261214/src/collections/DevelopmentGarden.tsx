import { useState, type CSSProperties } from 'react'
import { CardView } from '../games/solitaire/ui/CardView'
import type { Card, Rank, Suit } from '../games/solitaire/model/types'
import { gardenBack } from './gardenArtwork'
import './garden-preview.css'

const card = (rank: Rank, suit: Suit, faceUp = true): Card => ({ id: `garden-${rank}-${suit}`, rank, suit, faceUp })
const displayCards = [card('K', 'spades'), card('Q', 'hearts'), card('J', 'clubs'), card('10', 'diamonds'), card('9', 'spades'), card('8', 'hearts'), card('7', 'clubs')]

// Design review only. No accounts, provider calls, storage, entitlement grants or game writes.
export const DevelopmentGarden = () => {
  const [garden, setGarden] = useState(true)
  const [contrast, setContrast] = useState(false)
  const [profile, setProfile] = useState(false)
  const [largePrint, setLargePrint] = useState(false)
  const style = {
    '--zen-card-back-image': garden && !contrast ? `url("${gardenBack}")` : undefined,
  } as CSSProperties

  return <main className="garden-review">
    <div className="garden-review-note">Local design preview · proposed collection · purchases unavailable</div>
    <header className="garden-header"><a href="/" className="garden-brand">✧ ZenPlay</a><span>Optional collections</span><a href="/games/solitaire/">Play free games ↗</a></header>
    <div className="garden-intro"><p className="garden-eyebrow">A little more you</p><h1>Make yourself at home.</h1><p>Your favourite games. A setting to call your own.</p></div>
    <section className="garden-feature" aria-labelledby="garden-title">
      <div className="garden-preview-panel">
        <div className="garden-preview-controls" role="group" aria-label="Compare collection appearance">
          <button type="button" aria-pressed={!garden} onClick={() => setGarden(false)}>Standard</button>
          <button type="button" aria-pressed={garden} onClick={() => setGarden(true)}>English Garden</button>
        </div>
        <div className={`garden-board ${contrast ? 'high-contrast' : ''}`} data-garden={garden} data-contrast={contrast} style={style}>
          <div className="garden-board-heading"><span>{profile ? 'Your profile' : 'Solitaire'}</span><span>{contrast ? 'High contrast' : garden ? 'English Garden' : 'Standard'}</span></div>
          {profile ? <div className="garden-profile-scene" role="img" aria-label={garden ? 'Sample profile initial with a botanical frame' : 'Sample profile initial with the standard frame'}><div className={`garden-avatar ${garden && !contrast ? 'garden-avatar--botanical' : ''}`}>J</div><strong>Your quiet corner</strong><span>Sample profile</span></div>
            : <div className="garden-table zen-appearance-preview" style={style} data-card-style={largePrint ? 'large-print' : 'classic'} data-card-back={contrast ? 'high-contrast' : 'classic-blue'} role="img" aria-label={`${garden ? 'English Garden' : 'Standard'} Solitaire appearance sample. The same Classic Simplified card faces are retained.`}>
              <div className="garden-card-row"><CardView card={card('A', 'spades', false)} /><CardView card={card('6', 'diamonds')} /><span /><CardView card={card('A', 'clubs')} /><CardView placeholder placeholderKind="foundation" placeholderSuit="diamonds" /><CardView placeholder placeholderKind="foundation" placeholderSuit="hearts" /><CardView placeholder placeholderKind="foundation" placeholderSuit="spades" /></div>
              <div className="garden-card-row garden-tableau">{displayCards.map((item, index) => <div key={item.id} className="garden-sample-pile">{index > 0 ? <CardView card={{ ...item, faceUp: false }} /> : null}<div style={{ marginTop: index > 0 ? '14px' : 0 }}><CardView card={item} /></div></div>)}</div>
            </div>}
          <p className="garden-board-caption" aria-live="polite">{profile ? 'A matching frame for your profile.' : 'Appearance sample · your games play exactly as before.'}</p>
        </div>
        <div className="garden-view-controls" role="group" aria-label="Preview location"><button type="button" aria-pressed={!profile} onClick={() => setProfile(false)}>At the table</button><button type="button" aria-pressed={profile} onClick={() => setProfile(true)}>On your profile</button></div>
      </div>
      <div className="garden-offer"><p className="garden-eyebrow">Collection No. 01 · design proposal</p><h2 id="garden-title">English<br /> Garden</h2><p className="garden-description">Botanical details, deep green felt and a touch of gold. A peaceful setting for another hand.</p><ul><li>A botanical Solitaire card back</li><li>A matching garden-green table</li><li>A coordinating profile frame</li></ul><div className="garden-price">£4 <span>One-time price</span></div><p className="garden-ownership">One collection. Yours to return to.</p><button className="garden-unavailable" type="button" disabled>Design preview · not on sale</button><p className="garden-free-promise">Every game stays free and ad-free.</p></div>
    </section>
    <section className="garden-included" aria-labelledby="garden-included-title"><h2 id="garden-included-title">The little details, together.</h2><div className="garden-details-grid">
      <article><div className="garden-object garden-object--cards"><img src={gardenBack} alt="Original botanical card back with ivory flowers and gold stems" /></div><h3>A fresh hand</h3><p>New backs. The familiar, readable faces you already know.</p></article>
      <article><div className="garden-object garden-object--felt"><div className="garden-felt-swatch"><span>English Garden</span></div></div><h3>A softer setting</h3><p>Rich garden green, with a quiet woven texture.</p></article>
      <article><div className="garden-object"><div className="garden-avatar garden-avatar--botanical">J</div></div><h3>A personal touch</h3><p>A matching botanical frame for your profile.</p></article>
    </div></section>
    <details className="garden-accessibility"><summary>Check readability in this preview</summary><label><input type="checkbox" checked={contrast} onChange={event => setContrast(event.target.checked)} /> High contrast</label><label><input type="checkbox" checked={largePrint} onChange={event => setLargePrint(event.target.checked)} /> Large Print</label><p>Display settings stay free. High contrast takes priority over decorative materials.</p></details>
    <footer className="garden-footer">No subscription. No paid advantages. Just an optional change of scenery.</footer>
  </main>
}
