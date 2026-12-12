import { useState } from 'react'
import { StarArtwork } from './StarBadge'
import { nextStarStage, starPrice, starStage, starStages } from './model'
import type { useProfileStars } from './useProfileStars'

type Props = { stars: ReturnType<typeof useProfileStars>; name?: string }
export const ProfileStars = ({ stars, name }: Props) => {
  const [preview, setPreview] = useState<string | null>(null)
  const [expanded, setExpanded] = useState(false)
  const [adult, setAdult] = useState(false), [uk, setUk] = useState(false), [consent, setConsent] = useState(false)
  const [previousAccount, setPreviousAccount] = useState(stars.account)
  if (previousAccount !== stars.account) {
    setPreviousAccount(stars.account); setAdult(false); setUk(false); setConsent(false); setPreview(null); setExpanded(false)
  }
  const ownedStage = starStage(stars.count)
  const stage = starStages.find(item => item.id === preview) ?? ownedStage ?? starStages[0]
  const sample = !!preview || !ownedStage
  const next = stars.checked ? nextStarStage(stars.count) : null
  const currentIndex = ownedStage ? starStages.indexOf(ownedStage) : 0
  const start = Math.min(currentIndex, starStages.length - 3)
  const displayedStages = expanded ? starStages : starStages.slice(start, start + 3)
  const toggleGallery = () => { setExpanded(!expanded); if (expanded) setPreview(null) }
  const signIn = () => {
    const target = document.getElementById('account-email') ?? document.getElementById('account-code') ?? document.getElementById('account-title')
    if (target?.id === 'account-title') target.tabIndex = -1
    target?.focus(); target?.scrollIntoView({ block: 'center' })
  }
  return <section className="zp-stars" aria-labelledby="profile-stars-title" data-star-total={stars.count}>
    <div className="zp-stars-intro">
      <div><p className="zp-stars-eyebrow">Make it yours</p><h2 id="profile-stars-title">Your signature star.</h2><p>A small jewel. A little more you.</p></div>
      <span className="zp-stars-local">Local purchase test</span>
    </div>
    <div className="zp-stars-showcase">
      <div className="zp-stars-jewel" key={stage.id}><StarArtwork stage={stage} /><span>{sample ? 'Appearance preview' : 'Your current form'}</span></div>
      <div className="zp-stars-description">
        <p className="zp-stars-eyebrow">{sample ? 'Meet your star' : 'Your collection'}</p><h3>{stage.name}</h3>
        <p className="zp-stars-form">Form {starStages.indexOf(stage) + 1} of {starStages.length}</p>
        <p className="zp-stars-total">{!stars.online ? 'Reconnect to verify your collection' : stars.checked ? stars.count + (stars.count === 1 ? ' star collected' : ' stars collected') : stars.account ? 'Checking your collection…' : 'Your collection starts here'}</p>
        {preview ? <button className="zp-stars-text-button" onClick={() => setPreview(null)}>Back to my collection</button> : <p className="zp-stars-detail-note">A new look as your collection grows.</p>}
      </div>
    </div>
    <div className="zp-stars-tryon" data-star-tryon={stage.id} role="img" aria-label={stage.name + ' appearance preview beside ' + (name ?? 'your profile name')}>
      <span className="zp-stars-mini-avatar" aria-hidden="true">{name?.slice(0, 1).toUpperCase() ?? 'Y'}</span>
      <div><span>Try it beside your name</span><strong>{name ?? 'Your games room'}<span className="zp-stars-mini-badge"><StarArtwork stage={stage} /></span></strong></div>
      <span className="zp-stars-preview-tag">Preview</span>
    </div>
    {next ? <div className="zp-stars-next" data-next-star={next.id}>
      <StarArtwork stage={next} /><div><span className="zp-stars-next-eyebrow">Your next transformation</span><strong>Next: {next.name}</strong><p>{next.minimum - stars.count} more {next.minimum - stars.count === 1 ? 'star' : 'stars'} · {starPrice(next.minimum - stars.count)}</p></div>
      <button className="zp-stars-text-button" onClick={() => setPreview(next.id)}>Preview</button>
    </div> : stars.checked && ownedStage ? <p className="zp-stars-complete">All 20 forms reached. Celestial is your final form.</p> : null}
    <div className="zp-stars-purchase">
      <div className="zp-stars-offer-copy"><strong>One star · £2</strong><p>Optional. One time. No expiry.</p></div>
      {stars.account ? <details className="zp-stars-checkout">
        <summary>{stars.count ? 'Add one star · £2' : 'Get one star · £2'}</summary>
        <p className="zp-stars-small">This local test simulates checkout. No real money or card details.</p>
        <fieldset disabled={stars.busy}><legend>Before checkout</legend>
          <label><input id="star-adult" type="checkbox" checked={adult} onChange={event => setAdult(event.target.checked)} />I am 18 or over and authorised to pay.</label>
          <label><input id="star-uk" type="checkbox" checked={uk} onChange={event => setUk(event.target.checked)} />I live in the United Kingdom.</label>
          <label><input id="star-consent" type="checkbox" checked={consent} onChange={event => setConsent(event.target.checked)} />Deliver after payment confirmation. I have read the terms below; my 14-day refund rights remain.</label>
        </fieldset>
        <button className="zp-stars-buy" disabled={!stars.checked || !stars.online || stars.busy || !adult || !uk || !consent} onClick={() => void stars.checkout()}>Buy one star · £2 simulated</button>
      </details> : <a className="zp-stars-signin" href="#account-title" data-star-signin onClick={event => { event.preventDefault(); signIn() }}>Sign in to collect stars</a>}
      <p className="zp-stars-free-note">Just for your profile. Every game stays free.</p>
    </div>
    <p role="status" data-star-message className="zp-stars-small">{stars.message}</p>
    <div className="zp-stars-evolution">
      <div className="zp-stars-gallery-heading"><div><p className="zp-stars-eyebrow">{expanded ? 'The full constellation' : 'Your next little discoveries'}</p><span className="zp-stars-gallery-caption">20 gemstone forms to discover</span></div><button className="zp-stars-text-button" aria-expanded={expanded} aria-controls="star-stage-gallery" onClick={toggleGallery}>{expanded ? 'Show fewer' : 'See all 20 stars'}</button></div>
      <div id="star-stage-gallery" className={'zp-stars-stages' + (expanded ? ' zp-stars-stages--expanded' : '')} role="group" aria-label="Preview star appearances">
        {displayedStages.map(item => <button key={item.id} type="button" data-star-stage={item.id} aria-pressed={stage.id === item.id} onClick={() => setPreview(item.id)}>
          <StarArtwork stage={item} /><strong>{item.name}</strong><span>{item.minimum} {item.minimum === 1 ? 'star' : 'stars'}</span><span className="zp-stars-stage-price">{starPrice(item.minimum)} total</span>
          {stars.checked && stars.count >= item.minimum ? <span className="zp-stars-stage-state">{ownedStage?.id === item.id ? 'Current form' : 'Reached'}</span> : null}
        </button>)}
      </div>
      <p className="zp-stars-small">Example milestones · £2 per star · tap any form to try it on</p>
    </div>
    <div className="zp-stars-account-actions"><button className="zp-stars-text-button" disabled={!stars.account || !stars.online || stars.busy} onClick={() => void stars.restore()}>Restore / check stars</button>{stars.count > 0 ? <button className="zp-stars-text-button" onClick={stars.toggle}>{stars.visible ? 'Hide badge' : 'Show badge'}</button> : null}</div>
    <details className="zp-stars-terms"><summary>About stars & purchase terms</summary><p>£2 buys one decorative star for this account. Online sign-in and verification are required to show the badge; reconnect to restore it on another device. A local visibility preference never grants ownership. Stars are independent of favourite-game stars, earned rewards and game saves.</p><p>Local test terms: full, no-reason refunds within 14 days, with no fee deduction. Immediate delivery does not waive cancellation or refund rights. Any refund or open/lost dispute suspends the one star from that purchase; other stars remain. If the verified total drops below a stage, its badge changes accordingly. No expiry, random prizes or gameplay advantages.</p><p>Current stage thresholds are proposals for visual review. Live purchasing is unavailable. Every game and accessibility feature stays free.</p></details>
  </section>
}
