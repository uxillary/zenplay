import { useLayoutEffect, useRef, useState, type CSSProperties } from 'react'
import { starArtworkUrl } from './artwork'
import { starPrice, starStage, starStages } from './model'
import type { useProfileStars } from './useProfileStars'
import { starLive, starSimulation } from './useProfileStars'
import { printStarDocument, saveStarDocument, starOrderDocument, starTermsDocument } from './orderDocuments'
import { readProfileStarConfirmation, type StarOrder } from '../commerce/browser'
import { starAccent } from './collection'
import { saveProfileCard } from './profileCard'
import { audio } from '../audio/service'
import { StarDisplay } from './StarDisplay'
import { ProfileLook } from './ProfileLook'
import { StarSettingChoices } from './StarSettingChoices'
import { lightMarks, settingById, starStories } from './presentation'
import type { Achievement } from '../progression/catalogue'
import { PurchaseChanges } from './PurchaseChanges'
import { FavouriteShelf } from './FavouriteShelf'
import { readStarPreview } from './purchasePreview'
import { SavedLooks } from './SavedLooks'
import { lookAvailable, type SavedStarLook } from './lookbook'
import { StarGallery } from './StarGallery'
import { StarWorkspaceNav, type StarWorkspaceView } from './StarWorkspaceNav'
import { ChapterRewards } from './ChapterRewards'
import { NextTransformation } from './NextTransformation'
import { StageReveal } from './StageReveal'
import { AppearanceFeedback } from './AppearanceFeedback'
import { appearanceAvailable, sameAppearance, type StarAppearance } from './appearance'
import {StarPortrait} from './StarPortrait'
import {CollectionCardButton} from '../profile/CollectionCardButton'
import './star-studio.css'

type Props = { stars: ReturnType<typeof useProfileStars>; name?: string; keepsake?: Achievement | null }
export const ProfileStars = ({ stars, name, keepsake }: Props) => {
  const [preview, setPreview] = useState<string | null>(() => typeof window === 'undefined' ? null : readStarPreview(window.location.search))
  const [expanded, setExpanded] = useState(false)
  const [view, setView] = useState<StarWorkspaceView>('jewels')
  const [undo, setUndo] = useState<{before: StarAppearance; after: StarAppearance} | null>(null)
  const [appearanceMessage, setAppearanceMessage] = useState('')
  const [feedbackAnchor, setFeedbackAnchor] = useState<string | null>(null)
  const [quantity, setQuantity] = useState(1)
  const [purchasePreview, setPurchasePreview] = useState(false), [settingPreview, setSettingPreview] = useState<string | null>(null)
  const [finished, setFinished] = useState(false)
  const comparisonRef = useRef<HTMLElement>(null)
  const checkoutRef = useRef<HTMLDetailsElement>(null)
  const readyRef = useRef<HTMLHeadingElement>(null)
  useLayoutEffect(() => { if (finished) readyRef.current?.focus() }, [finished])
  const [adult, setAdult] = useState(false), [uk, setUk] = useState(false), [consent, setConsent] = useState(false)
  const [documentMessage,setDocumentMessage]=useState(''),[olderReference,setOlderReference]=useState(''),[olderOrder,setOlderOrder]=useState<StarOrder|null>(null)
  const accountRef=useRef(stars.account)
  useLayoutEffect(()=>{accountRef.current=stars.account},[stars.account])
  const [previousAccount, setPreviousAccount] = useState(stars.account)
  if (previousAccount !== stars.account) {
    setPreviousAccount(stars.account); setAdult(false); setUk(false); setConsent(false); setPreview(readStarPreview(location.search)); setExpanded(false); setQuantity(1); setPurchasePreview(false); setSettingPreview(null); setFinished(false); setView('jewels'); setUndo(null); setAppearanceMessage(''); setFeedbackAnchor(null)
    setOlderReference('');setOlderOrder(null);setDocumentMessage('')
  }
  const confirmation=olderOrder??stars.orders.find(order=>order.confirmation_text)
  const printConfirmation=(order:StarOrder)=>{try{printStarDocument(starOrderDocument(order,starLive));setDocumentMessage('')}catch(error){setDocumentMessage((error as Error).message)}}
  const findOlder=async()=>{const account=stars.account;setDocumentMessage('Checking your order…');try{const order=await readProfileStarConfirmation(starLive,olderReference.trim());if(accountRef.current!==account)return;setOlderOrder(order);setDocumentMessage('')}catch{if(accountRef.current===account){setOlderOrder(null);setDocumentMessage('That order is unavailable in this account. Check the reference or contact support.')}}}
  const purchaseQuantity = stars.pendingQuantity ?? quantity
  const ownedStage = starStage(stars.count)
  const stage = (purchasePreview ? starStage(stars.count + purchaseQuantity) : starStages.find(item => item.id === preview)) ?? stars.worn ?? starStages[0]
  const sample = !!preview || purchasePreview || !!settingPreview || !ownedStage
  const toggleGallery = () => { setExpanded(!expanded); if (expanded) setPreview(null) }
  const goal = stars.checked ? stars.goal : null
  const currentAppearance: StarAppearance = { worn: stars.preferences.worn === null ? null : stars.worn?.id ?? null, setting: stars.setting.id, accent: stars.preferences.accent, visible: stars.visible }
  if (undo && stars.checked && !sameAppearance(undo.after, currentAppearance)) { setUndo(null); setAppearanceMessage('') }
  const saveAppearance = (choice: StarAppearance) => {
    if (!stars.account || !stars.checked || !appearanceAvailable(stars.count, choice)) return false
    if (!stars.savePreferences({worn: choice.worn, setting: choice.setting, accent: choice.accent})) return false
    return choice.visible === stars.visible || stars.setBadgeVisibility(choice.visible)
  }
  const applyAppearance = (choice: StarAppearance, anchor: string | null = null) => {
    if (!stars.checked) return false
    if (sameAppearance(currentAppearance, choice)) {setFeedbackAnchor(anchor);setAppearanceMessage('Already your look.');return true}
    if (!saveAppearance(choice)) return false
    setUndo({before: currentAppearance, after: choice}); setFeedbackAnchor(anchor); setAppearanceMessage('Made yours.')
    return true
  }
  const clearPreview = () => { setPreview(null); setPurchasePreview(false); setSettingPreview(null) }
  const wear = () => { if (applyAppearance({...currentAppearance, worn: stage.id, setting: settingPreview ?? stars.setting.id, visible: true})) clearPreview() }
  const wearForm = (id: string) => { const applied = applyAppearance({...currentAppearance, worn: id, visible: true}, id); if (applied) clearPreview(); return applied }
  const undoAppearance = () => {
    if (!undo || !saveAppearance(undo.before)) return
    setUndo(null); setAppearanceMessage('Previous look restored.'); clearPreview()
    requestAnimationFrame(() => document.querySelector<HTMLElement>('[data-appearance-feedback] p')?.focus({preventScroll:true}))
  }
  const card = async () => { if (!stars.checked) return; const worn = stars.visible ? stars.worn : null; try { await saveProfileCard(name ?? 'My games room', worn, worn ? starArtworkUrl(worn) : null, { setting: stars.setting, keepsake: keepsake?.title }); setDocumentMessage('Card saved locally. It includes your display name; share it only if you choose.') } catch { setDocumentMessage('Your card could not be saved. Please try again.') } }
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
    if (wearNew && !applyAppearance({...currentAppearance, worn: stars.reveal.stage.id, visible: true})) return
    else if (!wearNew && !stars.preferences.worn && stars.reveal.before > 0 && !applyAppearance({...currentAppearance, worn: starStage(stars.reveal.before)?.id ?? null})) return
    stars.dismissReveal(); setPreview(null); setPurchasePreview(false); setSettingPreview(null); setFinished(true)
    if (checkoutRef.current) checkoutRef.current.open = false
  }
  const previewPurchase = () => { setPurchasePreview(true); setView('style'); requestAnimationFrame(() => {comparisonRef.current?.scrollIntoView({ block: 'center' }); comparisonRef.current?.focus()}) }
  const wearSavedLook = (look: SavedStarLook) => {
    if (!stars.checked || !lookAvailable(stars.count, look)) return false
    const applied = applyAppearance({worn: look.stage, setting: look.setting, accent: look.accent, visible: look.stage !== null})
    if (applied) clearPreview()
    return applied
  }
  const signIn = () => {
    const target = document.getElementById('account-email') ?? document.getElementById('account-code') ?? document.getElementById('account-title')
    if (target?.id === 'account-title') target.tabIndex = -1
    target?.focus(); target?.scrollIntoView({ block: 'center' })
  }
  const inGallery = !!feedbackAnchor && view === 'jewels'
  const feedback = stars.account && appearanceMessage ? <AppearanceFeedback stage={stars.checked && stars.visible ? stars.worn : null} setting={stars.setting} checked={stars.checked} name={name} message={appearanceMessage} inGallery={inGallery} hasUndo={!!undo} canUndo={!!undo && stars.checked && appearanceAvailable(stars.count,undo.before)} onUndo={undoAppearance} onDismiss={()=>{setUndo(null);setAppearanceMessage('');requestAnimationFrame(()=>{const target=inGallery?document.querySelector<HTMLButtonElement>(`[data-star-stage="${feedbackAnchor}"]`):null;(target??document.querySelector<HTMLButtonElement>('[data-stars-view][aria-selected=true]'))?.focus({preventScroll:true})})}} /> : null
  return <section className="zp-stars" aria-labelledby="profile-stars-title" data-star-total={stars.count} data-star-workspace style={{ '--star-accent': stars.preferences.accent && stars.worn ? starAccent(stars.worn) : undefined } as CSSProperties}>
    {stars.checked && stars.reveal ? <StageReveal key={stars.reveal.payment} reveal={stars.reveal} count={stars.count}>
      <button className="zp-stars-buy" onClick={() => finish(true)}>Wear {stars.reveal.stage.name}</button><button className="zp-stars-text-button" onClick={() => finish(false)}>Keep current look</button><button className="zp-stars-text-button" onClick={() => void audio.activate().then(allowed => { if (allowed) audio.play('reward') })}>Play a chime · uses your sound settings</button><button className="zp-stars-text-button" onClick={() => { stars.dismissReveal(); setFinished(true); if (checkoutRef.current) checkoutRef.current.open = false }}>Done</button>
    </StageReveal> : null}
    {finished && stars.checked ? <section className="zp-stars-ready" data-profile-ready data-wearing-star={stars.visible?stars.worn?.id:undefined} aria-labelledby="profile-ready-title"><p className="zp-stars-eyebrow">{stars.visible&&stars.worn?'Now wearing':'Made yours'}</p><h3 id="profile-ready-title" tabIndex={-1} ref={readyRef}>{stars.visible&&stars.worn?`${stars.worn.name}, made yours.`:'Your profile is ready.'}</h3><div className="zp-stars-ready-look">{stars.visible&&stars.worn?<StarPortrait key={stars.worn.id} stage={stars.worn}/>:null}<ProfileLook name={name} stage={stars.visible ? stars.worn : null} setting={stars.setting} keepsake={keepsake} count={stars.count} label="Your finished look" /></div><div>{stars.visible&&stars.worn?<CollectionCardButton account={stars.account} checked={stars.checked} label="See my card" className="zp-stars-buy" input={{name:name??'My games room',count:stars.count,worn:stars.worn.id,visible:stars.visible,setting:stars.setting.id,favourites:stars.favourites.map(stage=>stage.id),keepsake:keepsake?.title}}/>:<button className="zp-stars-text-button" onClick={()=>void card()}>Save my profile card</button>}<button className="zp-stars-text-button" onClick={() => document.querySelector<HTMLElement>('.zp-profile-hero')?.focus()}>Admire my profile</button><a className="zp-stars-text-button" href="/">Return to my games →</a></div><button className="zp-stars-text-button" onClick={() => { setFinished(false); setExpanded(true); setView('jewels') }}>Browse my collection</button></section> : null}
    <div className="zp-stars-intro">
      <div><p className="zp-stars-eyebrow">Make it yours</p><h2 id="profile-stars-title">Your signature star.</h2><p>A small jewel. A little more you.</p></div>
      {!starLive ? <span className="zp-stars-local">{starSimulation ? 'Local purchase test' : 'Test checkout · no real money'}</span> : null}
    </div>
    <div className="zp-stars-showcase" data-star-display={shownSetting.id} style={{'--display-paper':shownSetting.paper,'--display-trim':shownSetting.trim} as CSSProperties}>
      <StarDisplay key={stage.id + shownSetting.id} stage={stage} count={displayCount} setting={shownSetting} label={sample ? 'Appearance preview' : 'Your current form'} />
      <div className="zp-stars-description">
        <p className="zp-stars-eyebrow">{sample ? 'Meet your star' : 'Your collection'}</p><h3 id="signature-star-name" tabIndex={-1}>{stage.name}</h3>
        <p className="zp-stars-story">{starStories[stage.id]}</p>
        <p className="zp-stars-form">Form {starStages.indexOf(stage) + 1} of {starStages.length}</p>
        <p className="zp-stars-total">{!stars.online ? 'Reconnect to verify your collection' : stars.checked ? stars.count + (stars.count === 1 ? ' star collected' : ' stars collected') : stars.account ? 'Checking your collection…' : 'Your collection starts here'}</p>
        {preview || purchasePreview || settingPreview ? <button className="zp-stars-text-button" onClick={() => { setPreview(null); setPurchasePreview(false); setSettingPreview(null); setView('jewels') }}>Back to my collection</button> : <p className="zp-stars-detail-note">{stars.preferences.worn ? stars.worn?.id === stars.preferences.worn ? 'Your chosen look.' : 'Saved form unavailable · wearing your latest unlocked form.' : 'Evolves with your collection.'}</p>}
      </div>
    </div>
    {marks.slots > 0 ? <p className="zp-stars-light-caption" data-light-caption>{sample ? 'Preview: ' : ''}{marks.filled} / {marks.slots} collection light marks towards {marks.next?.name}.</p> : null}
    {stars.account && stars.checked ? <div className="zp-stars-primary-actions">
      {stage.minimum <= stars.count ? <button className="zp-stars-buy" data-star-wear disabled={!!(settingPreview && shownSetting.minimum > stars.count) || (stars.visible && stars.worn?.id === stage.id && stars.preferences.worn === stage.id && shownSetting.id === stars.setting.id)} onClick={wear}>{settingPreview ? 'Use this look' : 'Wear ' + stage.name}</button> : <button className="zp-stars-text-button" data-star-pin onClick={() => stars.savePreferences({ goal: stage.id })}>Pin {stage.name} as my goal</button>}
    </div> : null}
    {!inGallery ? feedback : null}
    <StarWorkspaceNav view={view} onChange={setView} />
    <section id="star-panel-jewels" role="tabpanel" aria-labelledby="star-view-jewels" data-star-workspace-panel="jewels" hidden={view !== 'jewels'} tabIndex={0}>
    {stars.checked ? <NextTransformation count={stars.count} goal={goal} pinned={stars.preferences.goal===goal?.id} onPreview={id=>{previewForm(id);requestAnimationFrame(()=>{const heading=document.getElementById('signature-star-name');heading?.focus({preventScroll:true});heading?.scrollIntoView({block:'center'})})}} onUnpin={()=>stars.savePreferences({goal:null})}/> : null}
    <StarGallery key={'gallery/' + (stars.account ?? 'guest')} stars={stars} expanded={expanded} selected={stage.id} preview={purchasePreview ? null : preview} name={name} keepsake={keepsake} onToggle={toggleGallery} onPreview={previewForm} onWear={wearForm} onClose={clearPreview} onSignIn={signIn} feedback={inGallery ? feedback : null} feedbackAnchor={feedbackAnchor} />
    <ChapterRewards count={stars.checked ? stars.count : null} onPreview={id => {setSettingPreview(id);setView('style');requestAnimationFrame(()=>document.querySelector<HTMLButtonElement>('[data-stars-view=style]')?.focus({preventScroll:true}))}} />
    </section>
    <section id="star-panel-style" role="tabpanel" aria-labelledby="star-view-style" data-star-workspace-panel="style" hidden={view !== 'style'} tabIndex={0}>
    <section className="zp-stars-comparison" ref={comparisonRef} tabIndex={-1} aria-label="Compare your profile appearances" data-star-comparison>
      <div><ProfileLook name={name} stage={stars.checked && stars.visible ? stars.worn : null} setting={stars.setting} keepsake={keepsake} count={stars.checked ? stars.count : undefined} label="Your look now" /><ProfileLook name={name} stage={comparisonStage} setting={shownSetting} keepsake={keepsake} count={comparisonCount} label={purchasePreview ? 'Available after this purchase' : 'With ' + comparisonStage.name} preview /></div>
      {purchasePreview && stars.checked ? <PurchaseChanges count={stars.count} quantity={purchaseQuantity} onSettingPreview={setSettingPreview} /> : <p>{!stars.checked ? 'Preview only. Sign in online to check your collection and remaining cost. ' : <>{purchasePreview ? purchaseQuantity + (purchaseQuantity === 1 ? ' star' : ' stars') + ' · ' + starPrice(purchaseQuantity) + ' total · ' : ''}{comparisonCost ? comparisonCost + (comparisonCost === 1 ? ' more star · ' : ' more stars · ') + starPrice(comparisonCost) + ' from your verified total' : 'This form is already unlocked.'} Choose whether to wear it.</>}</p>}
    </section>
    {stars.account && stars.checked ? <div className="zp-stars-style-actions">
      {stars.count > 0 ? <><button className="zp-stars-text-button" disabled={!stars.preferences.worn} onClick={() => { if (applyAppearance({...currentAppearance, worn: null})) clearPreview() }}>Auto-evolve my star</button><button className="zp-stars-text-button" data-favourite-star disabled={stage.minimum > stars.count || (!favourite && stars.favourites.length >= 3)} onClick={() => stars.savePreferences({ favourites: favourite ? stars.favourites.filter(item => item.id !== stage.id).map(item => item.id) : [...stars.favourites.map(item => item.id), stage.id] })}>{favourite ? 'Remove favourite' : 'Favourite this form'}</button><label><input type="checkbox" checked={stars.preferences.accent} onChange={event => applyAppearance({...currentAppearance, accent: event.target.checked})} /> Match profile accent</label></> : null}<button className="zp-stars-text-button" onClick={() => void card()}>Save my profile card</button>
    </div> : null}
    <section className="zp-stars-arrange"><h3>Choose your display</h3><StarSettingChoices count={stars.count} selected={stars.setting} preview={settingPreview ? shownSetting : null} onPreview={setSettingPreview} onUse={id => { if (applyAppearance({...currentAppearance, setting: id})) setSettingPreview(null) }} />{stars.count > 0 ? <label><input type="checkbox" data-star-shelf checked={stars.preferences.shelf} onChange={event => stars.savePreferences({ shelf: event.target.checked })} /> Show my favourite jewels on Home</label> : null}<h3>Your favourite shelf</h3><p>Three favourites for your profile.</p><FavouriteShelf stages={stars.favourites} onChange={ids => stars.savePreferences({ favourites: ids })} onPreview={previewForm} /><a href="#profile-keepsakes-title">Choose a free earned emblem for your profile →</a></section>
    </section>
    <section id="star-panel-looks" role="tabpanel" aria-labelledby="star-view-looks" data-star-workspace-panel="looks" hidden={view !== 'looks'} tabIndex={0}>
    {stars.account ? <SavedLooks key={stars.account} count={stars.count} checked={stars.checked} looks={stars.preferences.looks} purchasePreview={purchasePreview}
      candidate={preview || settingPreview ? { stage: stage.id, setting: shownSetting.id, accent: stars.preferences.accent } : { stage: stars.visible ? stars.worn?.id ?? null : null, setting: stars.setting.id, accent: stars.preferences.accent }}
      name={name} keepsake={keepsake} onChange={looks => stars.savePreferences({ looks })} onWear={wearSavedLook} /> : null}
    {!stars.account ? <div className="zp-stars-free-looks"><h3>A look for every mood.</h3><p>Keep three favourite combinations on this device.</p><button type="button" className="zp-stars-buy" onClick={signIn}>Sign in to save a look</button></div> : null}
    </section>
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
    <div className="zp-stars-account-actions"><button className="zp-stars-text-button" disabled={!stars.account || !stars.online || stars.busy} onClick={() => void stars.restore()}>Restore / check stars</button>{stars.count > 0 ? <button className="zp-stars-text-button" onClick={() => applyAppearance({...currentAppearance, visible: !stars.visible})}>{stars.visible ? 'Hide badge' : 'Show badge'}</button> : null}</div>
    <details className="zp-stars-terms"><summary>About stars & purchase terms</summary><p>£2 per decorative star; choose 1–25 per checkout. Online verification is required. Full, no-reason refunds within 14 days; immediate delivery does not waive your rights. Refunds remove one star per £2 refunded, rounded up for a part-star refund. Open or lost disputes suspend the whole order. Your other stars and free games remain.</p><button className="zp-stars-text-button" onClick={() => saveStarDocument(starTermsDocument(starLive), 'zenplay-profile-star-terms.txt')}>Save star purchase terms</button><pre className="whitespace-pre-wrap break-words font-sans text-sm">{starTermsDocument(starLive)}</pre></details>
    {stars.orders.length ? <details className="zp-stars-terms"><summary>Recent star orders</summary><p>Latest account orders. Payment status is checked online; a saved record does not prove current ownership.</p><ul>{stars.orders.slice(0, 10).map(order => <li key={order.id}><p><strong>{starPrice(order.amount_minor / 200)} · {order.amount_minor / 200} {order.amount_minor === 200 ? 'star' : 'stars'} · {order.status}</strong> · {new Date(order.created_at).toLocaleDateString('en-GB')}</p><button className="zp-stars-text-button" onClick={() => saveStarDocument(starOrderDocument(order, starLive), 'zenplay-star-order-' + order.id.replace(/[^a-zA-Z0-9-]/g, '') + '.txt')}>Save order {order.id.slice(0, 8)}</button></li>)}</ul></details> : null}
    {stars.account?<details className="zp-stars-terms"><summary>Find an older confirmation</summary><form onSubmit={event=>{event.preventDefault();void findOlder()}}><label>Order reference<input value={olderReference} onChange={event=>setOlderReference(event.target.value)} autoComplete="off"/></label><button className="zp-stars-text-button" disabled={!stars.online||!olderReference.trim()}>Find my confirmation</button></form></details>:null}
  </section>
}
