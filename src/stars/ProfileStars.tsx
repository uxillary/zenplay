import { useLayoutEffect, useRef, useState, type CSSProperties } from 'react'
import { StarArtwork } from './StarBadge'
import { starArtworkUrl } from './artwork'
import { nextStarStage, starPrice, starStage, starStages } from './model'
import type { useProfileStars } from './useProfileStars'
import { starLive, starSimulation } from './useProfileStars'
import { printStarDocument, saveStarDocument, starOrderDocument, starTermsDocument } from './orderDocuments'
import { readProfileStarConfirmation, type StarOrder } from '../commerce/browser'
import { starAccent, starChapters, starProgress } from './collection'
import { saveProfileCard } from './profileCard'
import { audio } from '../audio/service'
import { StarDisplay } from './StarDisplay'
import { ProfileLook } from './ProfileLook'
import { StarSettingChoices } from './StarSettingChoices'
import { chapterComplete, chapterDescriptions, lightMarks, settingById, starSettings, starStories } from './presentation'
import type { Achievement } from '../progression/catalogue'

type Props = { stars: ReturnType<typeof useProfileStars>; name?: string; keepsake?: Achievement | null }
export const ProfileStars = ({ stars, name, keepsake }: Props) => {
  const [preview, setPreview] = useState<string | null>(null)
  const [expanded, setExpanded] = useState(false)
  const [quantity, setQuantity] = useState(1)
  const [purchasePreview, setPurchasePreview] = useState(false), [settingPreview, setSettingPreview] = useState<string | null>(null)
  const [finished, setFinished] = useState(false)
  const comparisonRef = useRef<HTMLElement>(null)
  const checkoutRef = useRef<HTMLDetailsElement>(null)
  const [adult, setAdult] = useState(false), [uk, setUk] = useState(false), [consent, setConsent] = useState(false)
  const [documentMessage,setDocumentMessage]=useState(''),[olderReference,setOlderReference]=useState(''),[olderOrder,setOlderOrder]=useState<StarOrder|null>(null)
  const accountRef=useRef(stars.account)
  useLayoutEffect(()=>{accountRef.current=stars.account},[stars.account])
  const [previousAccount, setPreviousAccount] = useState(stars.account)
  if (previousAccount !== stars.account) {
    setPreviousAccount(stars.account); setAdult(false); setUk(false); setConsent(false); setPreview(null); setExpanded(false); setQuantity(1); setPurchasePreview(false); setSettingPreview(null); setFinished(false)
    setOlderReference('');setOlderOrder(null);setDocumentMessage('')
  }
  const confirmation=olderOrder??stars.orders.find(order=>order.confirmation_text)
  const printConfirmation=(order:StarOrder)=>{try{printStarDocument(starOrderDocument(order,starLive));setDocumentMessage('')}catch(error){setDocumentMessage((error as Error).message)}}
  const findOlder=async()=>{const account=stars.account;setDocumentMessage('Checking your order…');try{const order=await readProfileStarConfirmation(starLive,olderReference.trim());if(accountRef.current!==account)return;setOlderOrder(order);setDocumentMessage('')}catch{if(accountRef.current===account){setOlderOrder(null);setDocumentMessage('That order is unavailable in this account. Check the reference or contact support.')}}}
  const purchaseQuantity = stars.pendingQuantity ?? quantity
  const ownedStage = starStage(stars.count)
  const stage = (purchasePreview ? starStage(stars.count + purchaseQuantity) : starStages.find(item => item.id === preview)) ?? stars.worn ?? starStages[0]
  const sample = !!preview || purchasePreview || !!settingPreview || !ownedStage
  const next = stars.checked ? nextStarStage(stars.count) : null
  const currentIndex = ownedStage ? starStages.indexOf(ownedStage) : 0
  const start = Math.floor(currentIndex / 5) * 5
  const displayedStages = expanded ? starStages : starStages.slice(start, start + 5)
  const toggleGallery = () => { setExpanded(!expanded); if (expanded) setPreview(null) }
  const goal = stars.checked ? stars.goal : null
  const progress = goal ? starProgress(stars.count, goal) : null
  const wear = () => { stars.savePreferences({ worn: stage.id }); setPreview(null); setPurchasePreview(false) }
  const card = async () => { if (!stars.checked || !stars.worn) return; try { await saveProfileCard(name ?? 'My games room', stars.worn, starArtworkUrl(stars.worn), { setting: stars.setting, keepsake: keepsake?.title }); setDocumentMessage('Card saved locally. It includes your display name; share it only if you choose.') } catch { setDocumentMessage('Your card could not be saved. Please try again.') } }
  const shownSetting = settingPreview ? settingById(settingPreview) : stars.setting
  const displayCount = purchasePreview ? stars.count + purchaseQuantity : preview ? Math.max(stars.count, stage.minimum) : stars.count
  const marks = lightMarks(displayCount)
  const comparisonStage = preview || purchasePreview ? stage : goal ?? stage
  const comparisonCount = preview || purchasePreview ? displayCount : Math.max(stars.count, comparisonStage.minimum)
  const comparisonCost = Math.max(0, comparisonCount - stars.count)
  const favourite = stars.favourites.some(item => item.id === stage.id)
  const previewForm = (id: string) => { setPreview(id); setPurchasePreview(false) }
  const finish = (wearNew: boolean) => {
    if (!stars.reveal) return
    if (wearNew) stars.savePreferences({ worn: stars.reveal.stage.id })
    else if (!stars.preferences.worn && stars.reveal.before > 0) stars.savePreferences({ worn: starStage(stars.reveal.before)?.id ?? null })
    stars.dismissReveal(); setPreview(null); setPurchasePreview(false); setSettingPreview(null); setFinished(true)
    if (checkoutRef.current) checkoutRef.current.open = false
  }
  const previewPurchase = () => { setPurchasePreview(true); comparisonRef.current?.scrollIntoView({ block: 'center', behavior: 'instant' }); comparisonRef.current?.focus() }
  const signIn = () => {
    const target = document.getElementById('account-email') ?? document.getElementById('account-code') ?? document.getElementById('account-title')
    if (target?.id === 'account-title') target.tabIndex = -1
    target?.focus(); target?.scrollIntoView({ block: 'center' })
  }
  return <section className="zp-stars" aria-labelledby="profile-stars-title" data-star-total={stars.count} style={{ '--star-accent': stars.preferences.accent && stars.worn ? starAccent(stars.worn) : undefined } as CSSProperties}>
    {stars.checked && stars.reveal ? <section className="zp-stars-reveal" aria-labelledby="star-reveal-title" data-star-reveal>
      <StarArtwork stage={stars.reveal.stage} /><div><p className="zp-stars-eyebrow">A little moment, just for you</p><h3 id="star-reveal-title">{stars.reveal.unlocked ? `Meet ${stars.reveal.stage.name}.` : 'Your collection grew.'}</h3><p role="status">{stars.reveal.quantity} {stars.reveal.quantity === 1 ? 'star added' : 'stars added'} · {stars.count} now in your collection.</p></div>
      <div className="zp-stars-reveal-actions"><button className="zp-stars-buy" onClick={() => finish(true)}>Wear {stars.reveal.stage.name}</button><button className="zp-stars-text-button" onClick={() => finish(false)}>Keep current look</button><button className="zp-stars-text-button" onClick={() => void audio.activate().then(allowed => { if (allowed) audio.play('reward') })}>Play a chime · uses your sound settings</button><button className="zp-stars-text-button" onClick={() => { stars.dismissReveal(); setFinished(true); if (checkoutRef.current) checkoutRef.current.open = false }}>Done</button></div>
    </section> : null}
    {finished && stars.checked ? <section className="zp-stars-ready" data-profile-ready aria-labelledby="profile-ready-title"><p className="zp-stars-eyebrow">Made yours</p><h3 id="profile-ready-title">Your profile is ready.</h3><ProfileLook name={name} stage={stars.visible ? stars.worn : null} setting={stars.setting} keepsake={keepsake} label="Your finished look" /><div><button className="zp-stars-buy" onClick={() => document.querySelector<HTMLElement>('.zp-profile-hero')?.focus()}>Admire my profile</button><button className="zp-stars-text-button" onClick={() => void card()}>Save my profile card</button><a className="zp-stars-text-button" href="/">Return to my games →</a></div><button className="zp-stars-text-button" onClick={() => { setFinished(false); setExpanded(true) }}>Browse my collection</button></section> : null}
    <div className="zp-stars-intro">
      <div><p className="zp-stars-eyebrow">Make it yours</p><h2 id="profile-stars-title">Your signature star.</h2><p>A small jewel. A little more you.</p></div>
      {!starLive ? <span className="zp-stars-local">{starSimulation ? 'Local purchase test' : 'Test checkout · no real money'}</span> : null}
    </div>
    <div className="zp-stars-showcase">
      <StarDisplay key={stage.id + shownSetting.id} stage={stage} count={displayCount} setting={shownSetting} label={sample ? 'Appearance preview' : 'Your current form'} />
      <div className="zp-stars-description">
        <p className="zp-stars-eyebrow">{sample ? 'Meet your star' : 'Your collection'}</p><h3>{stage.name}</h3>
        <p className="zp-stars-story">{starStories[stage.id]}</p>
        <p className="zp-stars-form">Form {starStages.indexOf(stage) + 1} of {starStages.length}</p>
        <p className="zp-stars-total">{!stars.online ? 'Reconnect to verify your collection' : stars.checked ? stars.count + (stars.count === 1 ? ' star collected' : ' stars collected') : stars.account ? 'Checking your collection…' : 'Your collection starts here'}</p>
        {preview ? <button className="zp-stars-text-button" onClick={() => { setPreview(null); setPurchasePreview(false); setSettingPreview(null) }}>Back to my collection</button> : <p className="zp-stars-detail-note">{stars.preferences.worn ? stars.worn?.id === stars.preferences.worn ? 'Your chosen look. Your unlocked forms are yours to wear.' : 'Your chosen form needs more verified stars. Wearing your latest unlocked form.' : 'Evolving automatically with your collection.'}</p>}
      </div>
    </div>
    {marks.slots > 0 ? <p className="zp-stars-light-caption" data-light-caption>{sample ? 'Preview: ' : ''}{marks.filled} of {marks.slots} gold light marks between {starStage(displayCount)?.name} and {marks.next?.name}. Each extra star adds one; the next main form follows.</p> : null}
    {stars.account && stars.checked ? <div className="zp-stars-style-actions">
      {stage.minimum <= stars.count ? <button className="zp-stars-buy" data-star-wear disabled={stars.worn?.id === stage.id && stars.preferences.worn === stage.id} onClick={wear}>Wear {stage.name}</button> : <button className="zp-stars-text-button" data-star-pin onClick={() => stars.savePreferences({ goal: stage.id })}>Pin {stage.name} as my goal</button>}
      {stars.count > 0 ? <><button className="zp-stars-text-button" disabled={!stars.preferences.worn} onClick={() => { stars.savePreferences({ worn: null }); setPreview(null) }}>Auto-evolve my star</button><button className="zp-stars-text-button" data-favourite-star disabled={stage.minimum > stars.count || (!favourite && stars.favourites.length >= 3)} onClick={() => stars.savePreferences({ favourites: favourite ? stars.favourites.filter(item => item.id !== stage.id).map(item => item.id) : [...stars.favourites.map(item => item.id), stage.id] })}>{favourite ? 'Remove favourite' : 'Favourite this form'}</button><label><input type="checkbox" checked={stars.preferences.accent} onChange={event => stars.savePreferences({ accent: event.target.checked })} /> Match profile accent</label><button className="zp-stars-text-button" onClick={() => void card()}>Save my profile card</button></> : null}
    </div> : null}
    <section className="zp-stars-comparison" ref={comparisonRef} tabIndex={-1} aria-label="Compare your profile appearances" data-star-comparison>
      <div><ProfileLook name={name} stage={stars.checked && stars.visible ? stars.worn : null} setting={stars.setting} keepsake={keepsake} label="Your look now" /><ProfileLook name={name} stage={comparisonStage} setting={shownSetting} keepsake={keepsake} label={purchasePreview ? 'Available after this purchase' : 'With ' + comparisonStage.name} preview /></div>
      <p>{purchasePreview ? purchaseQuantity + (purchaseQuantity === 1 ? ' star' : ' stars') + ' · ' + starPrice(purchaseQuantity) + ' total · ' : ''}{comparisonCost ? comparisonCost + (comparisonCost === 1 ? ' more star · ' : ' more stars · ') + starPrice(comparisonCost) + ' from your verified total' : 'This form is already unlocked.'} Choose whether to wear it.</p>
    </section>
    <details className="zp-stars-arrange"><summary>Arrange your corner</summary><StarSettingChoices count={stars.count} selected={stars.setting} preview={settingPreview ? shownSetting : null} onPreview={setSettingPreview} onUse={id => { stars.savePreferences({ setting: id }); setSettingPreview(null) }} />{stars.count > 0 ? <label><input type="checkbox" data-star-shelf checked={stars.preferences.shelf} onChange={event => stars.savePreferences({ shelf: event.target.checked })} /> Show my favourite jewels on Home</label> : null}<p>Favourite up to three unlocked forms to arrange on your shelf.</p><a href="#profile-keepsakes-title">Choose a free earned emblem for your profile →</a></details>
    {next && goal?.id !== next.id ? <div className="zp-stars-next" data-next-star={next.id}>
      <StarArtwork stage={next} /><div><span className="zp-stars-next-eyebrow">Your next transformation</span><strong>Next: {next.name}</strong><p>{next.minimum - stars.count} more {next.minimum - stars.count === 1 ? 'star' : 'stars'} · {starPrice(next.minimum - stars.count)}</p></div>
      <button className="zp-stars-text-button" onClick={() => previewForm(next.id)}>Preview</button>
    </div> : !next && stars.checked && ownedStage ? <p className="zp-stars-complete">All 20 forms reached. Celestial is your final form.</p> : null}
    {goal && progress ? <section className="zp-stars-goal zp-stars-next" data-next-star={next?.id === goal.id ? next.id : undefined} data-star-goal={goal.id} aria-label="Your collection goal"><StarArtwork stage={goal} /><div><p className="zp-stars-eyebrow">{stars.preferences.goal === goal.id ? 'Your pinned goal' : 'Next in your collection'}</p><strong>{goal.name}</strong><p>{goal.minimum - stars.count} more {goal.minimum - stars.count === 1 ? 'star' : 'stars'} · {starPrice(goal.minimum - stars.count)}</p><progress aria-label={`Progress towards ${goal.name}`} value={progress.gained} max={progress.total} /><span className="zp-stars-small">{stars.count} of {goal.minimum} stars · Every star counts towards this form.</span></div><button className="zp-stars-text-button" onClick={() => previewForm(goal.id)}>Preview</button>{stars.preferences.goal ? <button className="zp-stars-text-button" onClick={() => stars.savePreferences({ goal: null })}>Unpin</button> : null}</section> : null}
    <div className="zp-stars-evolution">
      <div className="zp-stars-gallery-heading"><div><p className="zp-stars-eyebrow">{expanded ? 'The full constellation' : 'Your next little discoveries'}</p><span className="zp-stars-gallery-caption">20 gemstone forms to discover</span></div><button className="zp-stars-text-button" aria-expanded={expanded} aria-controls="star-stage-gallery" onClick={toggleGallery}>{expanded ? 'Show fewer' : 'See all 20 stars'}</button></div>
      <div id="star-stage-gallery" className="zp-stars-trays" role="group" aria-label="Preview star appearances">
        {starChapters.map((chapter, index) => {
          const forms = displayedStages.filter(item => Math.floor(starStages.indexOf(item) / 5) === index)
          if (!forms.length) return null
          const reached = forms.filter(item => stars.checked && stars.count >= item.minimum).length
          return <section className="zp-stars-tray" data-star-chapter={index} data-complete={chapterComplete(stars.count, index)} key={chapter} aria-label={chapter}><header><h3>{chapter}</h3><span>{reached} / 5 forms</span></header><p className="zp-stars-tray-story">{chapterDescriptions[index]}</p><div className="zp-stars-stages zp-stars-stages--chapter">
            {forms.map(item => <button key={item.id} type="button" data-star-stage={item.id} aria-pressed={stage.id === item.id} onClick={() => previewForm(item.id)}>
              <StarArtwork stage={item} /><strong>{item.name}</strong><span>{item.minimum} {item.minimum === 1 ? 'star' : 'stars'}</span><span className="zp-stars-stage-price">{starPrice(item.minimum)} total</span>
              <span className="zp-stars-stage-state">{stars.checked && stars.count >= item.minimum ? stars.worn?.id === item.id ? 'Wearing' : 'Unlocked' : stars.preferences.goal === item.id ? 'Pinned goal' : 'Preview'}</span>
            </button>)}
          </div><p className="zp-stars-tray-benefit">{chapterComplete(stars.count, index) ? 'Complete · ' + starSettings[index + 1].name + ' display unlocked' : 'Complete this tray to unlock the ' + starSettings[index + 1].name + ' display.'}</p></section>
        })}
      </div>
      <p className="zp-stars-small">{starLive ? '£2 per star · tap any form to try it on' : 'Example milestones · £2 per star · tap any form to try it on'}</p>
    </div>
    {!finished ? <div className="zp-stars-purchase">
      <div className="zp-stars-offer-copy"><strong>Each star · £2</strong><p>Optional. One time. No expiry.</p></div>
      {stars.account ? <details className="zp-stars-checkout" ref={checkoutRef}>
        <summary>{stars.pendingQuantity ? `Continue reserved order · ${starPrice(stars.pendingQuantity)}` : 'Choose stars · £2 each'}</summary>
        <p className="zp-stars-small">{starSimulation ? 'This local test simulates checkout. No real money or card details.' : starLive ? 'Stripe hosts secure checkout. Review your chosen quantity and total before paying.' : 'Stripe test checkout. No real money.'}</p>
        <p className="zp-stars-small">Your complete confirmation is placed in your private Profile orders when payment is verified, before your star becomes available. You can save or print it. A Stripe receipt is separate.</p>
        <div className="zp-stars-quantity"><label htmlFor="star-quantity">Stars to add · £2 each</label><select id="star-quantity" value={purchaseQuantity} disabled={stars.busy || !!stars.pendingQuantity} onChange={event => { setQuantity(Number(event.target.value)); setConsent(false) }}>{Array.from({ length: 25 }, (_, i) => i + 1).map(value => <option value={value} key={value}>{value} {value === 1 ? 'star' : 'stars'} · {starPrice(value)}</option>)}</select>{goal && !stars.pendingQuantity && goal.minimum - stars.count <= 25 ? <button className="zp-stars-text-button" onClick={() => { setQuantity(goal.minimum - stars.count); setConsent(false) }}>Exactly enough for {goal.name} · {starPrice(goal.minimum - stars.count)}</button> : null}{stars.pendingQuantity ? <p>An unfinished order is reserved for {stars.pendingQuantity} {stars.pendingQuantity === 1 ? 'star' : 'stars'}. Checkout resumes that order. Contact support if you need a different quantity.</p> : null}<p>Total {starPrice(purchaseQuantity)} · No subscription or bulk discount.</p><button type="button" className="zp-stars-text-button" data-preview-star-purchase onClick={previewPurchase}>See what changes with this purchase</button></div>
        {!stars.checkoutAvailable ? <p role="status" className="zp-stars-small">New star purchases are currently unavailable. Existing stars can still be restored.</p> : null}
        <fieldset disabled={stars.busy}><legend>Before checkout</legend>
          <label><input id="star-adult" type="checkbox" checked={adult} onChange={event => setAdult(event.target.checked)} />I am 18 or over and authorised to pay.</label>
          <label><input id="star-uk" type="checkbox" checked={uk} onChange={event => setUk(event.target.checked)} />I live in the United Kingdom.</label>
          <label><input id="star-consent" type="checkbox" checked={consent} onChange={event => setConsent(event.target.checked)} />Deliver after payment confirmation. I have read the terms below; my 14-day refund rights remain.</label>
        </fieldset>
        <button className="zp-stars-buy" disabled={!stars.checked || !stars.checkoutAvailable || !stars.online || stars.busy || !adult || !uk || !consent} onClick={() => void stars.checkout(purchaseQuantity)}>Buy {purchaseQuantity === 1 ? 'one star' : `${purchaseQuantity} stars`} · {starPrice(purchaseQuantity)}{starSimulation ? ' simulated' : starLive ? '' : ' test'}</button>
      </details> : <a className="zp-stars-signin" href="#account-title" data-star-signin onClick={event => { event.preventDefault(); signIn() }}>Sign in to collect stars</a>}
      <p className="zp-stars-free-note">Just for your profile. Every game stays free. <a href="/profile-stars/terms/">Purchase, refund &amp; support policy</a> · <a href="/privacy/">Privacy notice</a></p>
    </div>
    : null}
    <p role="status" data-star-message className="zp-stars-small">{stars.message}</p>
    {confirmation?.confirmation_text?<section className="zp-stars-terms" data-star-confirmation aria-labelledby="star-confirmation-title"><h3 id="star-confirmation-title">Your purchase confirmation</h3><p>Order {confirmation.id.slice(0,8)} · Current status: {confirmation.status}. This status is checked online; your frozen confirmation records the original purchase.</p><p>{confirmation.confirmation_kind==='historical_copy'?'Replacement historical copy — this does not prove when an earlier confirmation was delivered.':'Your complete confirmation was frozen with the verified payment before the star became available.'}</p><div className="zp-stars-account-actions"><button className="zp-stars-text-button" onClick={()=>saveStarDocument(starOrderDocument(confirmation,starLive),'zenplay-star-confirmation-'+confirmation.id+'.txt')}>Save complete confirmation</button><button className="zp-stars-text-button" onClick={()=>printConfirmation(confirmation)}>Print confirmation</button></div><details><summary>Read your complete confirmation</summary><pre className="whitespace-pre-wrap break-words font-sans text-sm">{confirmation.confirmation_text}</pre></details></section>:null}
    {documentMessage?<p role="status" className="zp-stars-small">{documentMessage}</p>:null}
    <div className="zp-stars-account-actions"><button className="zp-stars-text-button" disabled={!stars.account || !stars.online || stars.busy} onClick={() => void stars.restore()}>Restore / check stars</button>{stars.count > 0 ? <button className="zp-stars-text-button" onClick={stars.toggle}>{stars.visible ? 'Hide badge' : 'Show badge'}</button> : null}</div>
    <details className="zp-stars-terms"><summary>About stars & purchase terms</summary><p>£2 per decorative star; choose 1–25 per checkout. Online verification is required. Full, no-reason refunds within 14 days; immediate delivery does not waive your rights. Refunds remove one star per £2 refunded, rounded up for a part-star refund. Open or lost disputes suspend the whole order. Your other stars and free games remain.</p><button className="zp-stars-text-button" onClick={() => saveStarDocument(starTermsDocument(starLive), 'zenplay-profile-star-terms.txt')}>Save star purchase terms</button><pre className="whitespace-pre-wrap break-words font-sans text-sm">{starTermsDocument(starLive)}</pre></details>
    {stars.orders.length ? <details className="zp-stars-terms"><summary>Recent star orders</summary><p>Latest account orders. Payment status is checked online; a saved record does not prove current ownership.</p><ul>{stars.orders.slice(0, 10).map(order => <li key={order.id}><p><strong>{starPrice(order.amount_minor / 200)} · {order.amount_minor / 200} {order.amount_minor === 200 ? 'star' : 'stars'} · {order.status}</strong> · {new Date(order.created_at).toLocaleDateString('en-GB')}</p><button className="zp-stars-text-button" onClick={() => saveStarDocument(starOrderDocument(order, starLive), 'zenplay-star-order-' + order.id.replace(/[^a-zA-Z0-9-]/g, '') + '.txt')}>Save order {order.id.slice(0, 8)}</button></li>)}</ul></details> : null}
    {stars.account?<details className="zp-stars-terms"><summary>Find an older confirmation</summary><form onSubmit={event=>{event.preventDefault();void findOlder()}}><label>Order reference<input value={olderReference} onChange={event=>setOlderReference(event.target.value)} autoComplete="off"/></label><button className="zp-stars-text-button" disabled={!stars.online||!olderReference.trim()}>Find my confirmation</button></form></details>:null}
  </section>
}
