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
import './garden-preview.css'
import './garden-purchase.css'

const hostedTest = import.meta.env.DEV && import.meta.env.VITE_GARDEN_HOSTED_TEST === 'enabled' && import.meta.env.VITE_SUPPORT_CHECKOUT_MODE === 'test' && ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname)

const GardenPurchase = () => {
  const purchase = useGardenPurchase()
  const { effectiveSettings: settings, setSetting } = useAccessibility()
  const rewards = useRewards()
  const [adult, setAdult] = useState(false), [uk, setUk] = useState(false), [consent, setConsent] = useState(false)
  const [previousAccount, setPreviousAccount] = useState(purchase.account)
  if (previousAccount !== purchase.account) {
    setPreviousAccount(purchase.account); setAdult(false); setUk(false); setConsent(false)
  }
  const decorated = purchase.equipped && !settings.highContrast
  return <div className="garden-purchase" style={{ '--garden-purchased-back': `url("${gardenBack}")` } as CSSProperties}>
    <header className="garden-purchase-header"><a href="/dev/english-garden/">← Collection preview</a><p>{hostedTest ? 'Hosted Stripe test · disposable account · no real money' : 'Local simulator · no real money or provider connection'}</p></header>
    <section className="garden-purchase-offer" aria-labelledby="garden-purchase-title">
      <div className="garden-purchase-art"><img src={gardenBack} alt="English Garden botanical card back" /><span className={`garden-avatar ${decorated ? 'garden-avatar--botanical' : ''}`} data-garden-profile aria-label="Your profile appearance">♧</span></div>
      <div><p className="garden-eyebrow">One collection · three matching pieces</p><h1 id="garden-purchase-title">English Garden</h1><p>Botanical Solitaire backs, a garden-green table and a matching profile frame.</p><p><strong>£4 once</strong> · {hostedTest ? 'Stripe test purchase' : 'simulated purchase'}</p>
        <p>Free games and accessibility stay free. Your card faces, saved hand and earned accessories keep their existing choices.</p>
        <details><summary>Test terms and offline use</summary><p>One account owns the three cosmetic pieces after a verified test payment. No subscription or gameplay advantage. The proposed refund policy is a full refund within 14 days; immediate delivery does not waive it. Any refund or open/lost dispute suspends the collection.</p><p>In this pilot, ownership is verified online after sign-in/reload. An already verified collection can stay equipped in this session for up to 24 hours offline. Reconnect checks ownership again. Stored selections never prove purchase. Durable offline ownership is not implemented.</p><p>Test terms version: {gardenTermsVersion}. Commercial release awaits qualification; live checkout is disabled.</p></details>
        {purchase.owned ? <div className="garden-purchase-actions"><button className="zen-game-button" disabled={purchase.busy || purchase.equipped} onClick={() => void purchase.equip()}>{purchase.equipped ? 'English Garden equipped' : 'Equip English Garden'}</button><button className="zen-game-button" disabled={!purchase.equipped} onClick={purchase.remove}>Use saved free appearance</button></div> : <><fieldset disabled={purchase.busy || !purchase.account} className="garden-purchase-payer"><legend>{hostedTest ? 'Before Stripe test checkout' : 'Before simulated checkout'}</legend><label><input id="garden-adult" type="checkbox" checked={adult} onChange={e => setAdult(e.target.checked)} />I am 18 or over and authorised to use this payment method.</label><label><input id="garden-uk" type="checkbox" checked={uk} onChange={e => setUk(e.target.checked)} />I live in the United Kingdom.</label><label><input id="garden-consent" type="checkbox" checked={consent} onChange={e => setConsent(e.target.checked)} />I have read the test terms. Deliver after confirmed payment; 14-day refund rights remain.</label></fieldset><button className="zen-game-button" disabled={!purchase.account || !purchase.checked || purchase.busy || !purchase.online || !adult || !uk || !consent} onClick={() => void purchase.checkout()}>{hostedTest ? 'Open Stripe test checkout · £4' : 'Try English Garden checkout · £4 simulated'}</button></>}
        <div className="garden-purchase-actions"><button className="zen-game-button" disabled={!purchase.account || !purchase.online || purchase.busy} onClick={() => void purchase.restore()}>Check collection / restore purchase</button><a className="zen-game-button" href="#garden-game">See your table</a></div><p role="status" data-garden-message>{purchase.message}</p>
      </div>
    </section>
    <section className="garden-purchase-account"><AccountPanel games={games} localProfile={null} /></section>
    <div className="garden-purchase-display"><label><input type="checkbox" checked={settings.highContrast} onChange={e => setSetting('highContrast', e.target.checked)} />High contrast</label><p>The game below uses this browser’s existing local save. Equipping changes materials only.</p></div>
    <div id="garden-game" className="garden-live-preview" data-equipped={decorated}>
      <AppFrame workspace solitaire solitaireTableTheme={settings.solitaireTableTheme} rewardAppearance={rewardAppearance(rewards.record, !settings.highContrast)}><GameShell title="Solitaire" help={<p>Play the same Solitaire hand. The collection only changes appearance.</p>}><SolitaireScreen settings={settings} onSettingChange={setSetting} onBack={() => document.getElementById('garden-purchase-title')?.scrollIntoView()} onSaveAvailabilityChange={() => {}} onSaveFailure={() => {}} onSaveRecovery={() => {}} /></GameShell></AppFrame>
    </div>
  </div>
}

export const DevelopmentGardenPurchase = () => import.meta.env.DEV && (import.meta.env.VITE_COMMERCE_SIMULATION === 'loopback' || hostedTest)
  ? <AccessibilityProvider><RewardsProvider><GardenPurchase /></RewardsProvider></AccessibilityProvider>
  : <main className="p-6"><h1>English Garden purchase preview</h1><p>Run <code>node --experimental-strip-types scripts/preview-garden-purchase.mjs</code> to open the local simulator. Purchases are unavailable here.</p></main>
