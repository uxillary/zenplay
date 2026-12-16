import { useState, type CSSProperties } from 'react'
import { AccessibilityProvider } from '../app/AccessibilityProvider'
import { useAccessibility } from '../app/accessibilityContext'
import { RewardsProvider } from '../rewards/RewardsProvider'
import { useRewards } from '../rewards/context'
import { rewardAppearance } from '../rewards/artwork'
import { AppFrame } from '../seo/PublicShell'
import { SolitaireScreen } from '../games/solitaire/ui/SolitaireScreen'
import { GameShell } from '../components/GameShell'
import { AccountPanel } from '../components/AccountPanel'
import { games } from '../app/gameRegistry'
import { gardenBack } from './gardenArtwork'
import { useGardenPurchase } from './useGardenPurchase'
import { gardenTermsVersion } from '../../supabase/functions/_shared/supportOffers'
import { gardenPurchaseInformation } from './gardenPurchaseInformation'
import './garden-preview.css'
import './garden-purchase.css'

const review = import.meta.env.MODE === 'garden-review'
const hostedTest = (import.meta.env.DEV || review) && import.meta.env.VITE_GARDEN_HOSTED_TEST === 'enabled' && import.meta.env.VITE_SUPPORT_CHECKOUT_MODE === 'test' && ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname)
const GardenPurchase = () => {
  const purchase = useGardenPurchase()
  const { effectiveSettings: settings, setSetting } = useAccessibility()
  const rewards = useRewards()
  const [adult, setAdult] = useState(false), [uk, setUk] = useState(false), [consent, setConsent] = useState(false)
  const [accountOpen, setAccountOpen] = useState(false), [preview, setPreview] = useState(false), [gameNotice, setGameNotice] = useState('')
  const [previousAccount, setPreviousAccount] = useState(purchase.account)
  if (previousAccount !== purchase.account) { setPreviousAccount(purchase.account); setAdult(false); setUk(false); setConsent(false); setPreview(false) }
  const decorated = purchase.equipped && !settings.highContrast
  const showAccount = () => { setAccountOpen(true); requestAnimationFrame(() => document.getElementById('garden-account')?.scrollIntoView({ block: 'start' })) }
  const restore = () => { if (!purchase.account) showAccount(); else void purchase.restore() }
  const saveInformation = () => {
    const url = URL.createObjectURL(new Blob([gardenPurchaseInformation], { type: 'text/plain;charset=utf-8' })), link = document.createElement('a')
    link.href = url; link.download = 'zenplay-english-garden-purchase-preview.txt'; link.click(); setTimeout(() => URL.revokeObjectURL(url), 1000)
  }
  return <div className="garden-purchase garden-store" style={{ '--garden-purchased-back': `url("${gardenBack}")` } as CSSProperties}>
    <div className="garden-store-review">Purchase preview · {hostedTest ? 'Stripe test checkout' : 'local test checkout'} · no real money</div>
    <header className="garden-store-nav"><a href="/" className="garden-brand">✧ ZenPlay</a><span>Collections</span><a href="/">Play free games ↗</a></header>
    <main className="garden-store-content">
      <section className="garden-store-hero" aria-labelledby="garden-purchase-title">
        <div className="garden-store-art"><span className="garden-store-art-label">Collection No. 01</span><img src={gardenBack} alt="English Garden card back with ivory flowers, leaves and gold stems" /><div className="garden-store-art-detail"><span className="garden-store-material" /><span className="garden-avatar garden-avatar--botanical" aria-hidden="true">J</span></div><span className="garden-store-art-caption">A matching back, table & profile frame</span></div>
        <div className="garden-store-offer"><p className="garden-eyebrow">A little more you</p><h1 id="garden-purchase-title">English Garden</h1><p className="garden-store-intro">A quiet corner of the garden, at your table.</p><p>Botanical details, rich green felt and a touch of gold for your favourite hand of Solitaire.</p><div className="garden-store-price"><strong>£4 once</strong><span>One collection · no subscription</span></div>
          <ul className="garden-store-includes"><li>Botanical Solitaire card back</li><li>Garden-green playing table</li><li>Matching botanical profile frame</li></ul>
          {purchase.owned ? <div className="garden-store-owned"><p>✓ In your collection</p><div className="garden-purchase-actions"><button className="zen-game-button garden-store-primary" disabled={purchase.busy || purchase.equipped} onClick={() => { setPreview(false); void purchase.equip() }}>{purchase.equipped ? 'English Garden equipped' : 'Equip English Garden'}</button><button className="zen-game-button" disabled={!purchase.equipped} onClick={() => { setPreview(false); purchase.remove() }}>Use saved free appearance</button></div><span className={`garden-avatar ${decorated ? 'garden-avatar--botanical' : ''}`} data-garden-profile aria-label="Your profile appearance">J</span></div> : !purchase.account ? <button className="zen-game-button garden-store-primary" onClick={showAccount}>Sign in to buy · £4</button> : <><fieldset className="garden-purchase-payer" disabled={purchase.busy}><legend>Before test checkout</legend><label><input id="garden-adult" type="checkbox" checked={adult} onChange={e => setAdult(e.target.checked)} />I am 18 or over and authorised to use this payment method.</label><label><input id="garden-uk" type="checkbox" checked={uk} onChange={e => setUk(e.target.checked)} />I live in the United Kingdom.</label><label><input id="garden-consent" type="checkbox" checked={consent} onChange={e => setConsent(e.target.checked)} />I have read the purchase information below. Deliver after confirmed payment; 14-day refund rights remain.</label></fieldset><button className="zen-game-button garden-store-primary" disabled={!purchase.canBuy || purchase.busy || !adult || !uk || !consent} onClick={() => void purchase.checkout()}>{hostedTest ? 'Open Stripe test checkout · £4' : 'Try English Garden checkout · £4 simulated'}</button></>}
          <div className="garden-store-secondary"><button type="button" onClick={() => { setPreview(value => !value); requestAnimationFrame(() => document.getElementById('garden-game')?.scrollIntoView()) }} aria-pressed={preview}>{preview ? 'End table preview' : 'Preview on your table'}</button><button type="button" disabled={purchase.busy || !!purchase.account && !purchase.online} onClick={restore}>Restore purchases</button>{purchase.account ? <button type="button" onClick={showAccount}>Your account</button> : null}</div>
          <p className="garden-store-free">All games stay free and ad-free. Accessibility is always included.</p><p role="status" data-garden-message>{purchase.message}</p>
          {purchase.offlineUntil ? <p className="garden-store-offline">✓ Saved for offline use until {new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }).format(purchase.offlineUntil)}. Connecting refreshes your ownership check.</p> : purchase.owned ? <p className="garden-store-offline">Offline setup is not configured on this hosted preview yet.</p> : null}
        </div>
      </section>
      <section className="garden-store-info" aria-labelledby="garden-purchase-info"><div><h2 id="garden-purchase-info">Yours to come back to.</h2><p>Sign in to the same account to restore your collection on another device. Choose its appearance separately on each one.</p></div><details><summary>Purchase information & refunds</summary><p>£4 total, once. This is a test preview; no real money is taken. The proposed collection refund policy is a full refund within 14 days, with immediate delivery preserving those rights.</p><pre>{gardenPurchaseInformation}</pre><button type="button" className="zen-game-button" onClick={saveInformation}>Save purchase information</button><p className="garden-store-version">Test terms: {gardenTermsVersion}</p></details></section>
      {accountOpen ? <section id="garden-account" className="garden-purchase-account"><div className="garden-store-account-heading"><h2>Your account</h2><button className="zen-game-button" onClick={() => setAccountOpen(false)}>Close account details</button></div><AccountPanel games={games} localProfile={null} /></section> : null}
      <section className="garden-store-table-heading"><div><p className="garden-eyebrow">See it in play</p><h2>Your familiar game.</h2><p>{preview ? 'Temporary appearance preview. No purchase or ownership is granted.' : 'Your saved hand and card faces stay exactly as you chose them.'}</p></div><label><input type="checkbox" checked={settings.highContrast} onChange={e => setSetting('highContrast', e.target.checked)} />High contrast</label></section>
      {gameNotice ? <p role="alert">{gameNotice}</p> : null}
    </main>
    <div id="garden-game" className="garden-live-preview" data-equipped={decorated} data-preview={preview && !settings.highContrast}>
      <AppFrame workspace solitaire solitaireTableTheme={settings.solitaireTableTheme} rewardAppearance={rewardAppearance(rewards.record, !settings.highContrast)}><GameShell title="Solitaire" help={<p>Play the same Solitaire hand. A collection changes appearance only.</p>}><SolitaireScreen settings={settings} onSettingChange={setSetting} onBack={() => document.getElementById('garden-purchase-title')?.scrollIntoView()} onSaveAvailabilityChange={() => {}} onSaveFailure={() => setGameNotice('Your last move could not be saved on this device. Keep this page open while you check storage.')} onSaveRecovery={() => setGameNotice('The saved hand could not be restored. Your collection choices remain separate.')} /></GameShell></AppFrame>
    </div>
  </div>
}
export const DevelopmentGardenPurchase = () => (import.meta.env.DEV || review) && (import.meta.env.VITE_COMMERCE_SIMULATION === 'loopback' || hostedTest)
  ? <AccessibilityProvider><RewardsProvider><GardenPurchase /></RewardsProvider></AccessibilityProvider>
  : <main className="p-6"><h1>English Garden purchase preview</h1><p>Run <code>node --experimental-strip-types scripts/preview-garden-purchase.mjs</code> for the private test preview. Purchases are unavailable here.</p></main>
