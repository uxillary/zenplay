/// <reference types="vite/client" />
const privacyUpdated = '14 December 2026'

const sections = [
  ['local-play', 'Your games and device'],
  ['accounts', 'Optional accounts'],
  ['collection-showcases', 'Public collection showcases'],
  ['support', 'Contacting us'],
  ['providers', 'Providers and transfers'],
  ['retention', 'How long we keep information'],
  ['rights', 'Your choices and rights'],
] as const

export const PrivacyPage = () => <article className="zp-privacy" aria-labelledby="privacy-title">

  <div className="zp-privacy-intro">
    <p className="zp-eyebrow">Your information · Your choices</p>
    <h1 id="privacy-title" data-screen-heading tabIndex={-1}>Privacy notice</h1>
    <p className="zp-privacy-lead">A little time to play. A clear view of your privacy.</p>
    <p>Last updated <time dateTime="2026-12-14">{privacyUpdated}</time>. This notice covers ZenPlay’s website and installed web app.</p>
  </div>
  <aside className="zp-privacy-summary" aria-labelledby="privacy-summary-title">
    <h2 id="privacy-summary-title">At a glance</h2>
    <ul>
      <li>You can play every game without an account or payment.</li>
      <li>Your games and playing record stay in this browser. Cloud saves are not available in this release.</li>
      <li>We do not use advertising trackers or gameplay analytics, sell your personal information, or use it for advertising profiles.</li>
      <li>Questions or a privacy request? Email <a href="mailto:support@adamj.link">support@adamj.link</a>.</li>
    </ul>
  </aside>
  <nav className="zp-privacy-contents" aria-label="In this privacy notice">
    {sections.map(([id, title]) => <a key={id} href={`#${id}`}>{title}</a>)}
  </nav>
  <div className="zp-privacy-body">
    <section aria-labelledby="privacy-operator">
      <h2 id="privacy-operator">Who looks after your information</h2>
      <p>ZenPlay is operated by <strong>Adam Johnston trading as Uxillary</strong>, the controller responsible for the personal information described here.</p>
      <address>Email: <a href="mailto:support@adamj.link">support@adamj.link</a><br />Post: 14 Haughgate Terrace, Leven, KY8 4RZ, Scotland, United Kingdom<br />Phone: <a href="tel:+447850478575">+44 7850 478575</a><br />Business website: <a href="https://adamj.link/">adamj.link</a></address>
    </section>
    <section id="local-play" aria-labelledby="privacy-local-title">
      <h2 id="privacy-local-title">Your games and device</h2>
      <p>Supported unfinished games, results, Daily Table and weekly journey progress, illustrated journey keepsakes, achievements, earned accessories, favourites, a local display name and preferences are stored in your browser. The offline app also stores public game files. These use browser storage, including local storage, IndexedDB and the service-worker cache, so play and your choices can work without a connection.</p>
      <p>Guest gameplay does not upload these records to us. If you choose to connect progress in Profile, the supported records described below are synchronised with your account. Cloudflare, our hosting provider, still receives technical request information such as your IP address, requested address, browser/device information and request time to deliver and protect the site. Guest play does not mean that no technical information reaches a provider.</p>
      <p>Local storage provides the play, saves and settings you request. We use necessary hosting/security information for our legitimate interests in delivering a reliable free service and preventing abuse, while limiting collection and access.</p>
      <p>Cloudflare Web Analytics is disabled. We do not run optional visitor analytics, advertising cookies, cross-site tracking or fingerprinting. Display and accessibility choices configure the app; we do not use them to infer health conditions.</p>
      <p>Use <a href="/settings/">Settings</a> to review the local-data controls and <a href="/profile/">Profile</a> to export your progress or manage your local name. Clearing site data, using a different browser or losing your device can remove local progress. Connected progress can continue on another signed-in device after a successful sync. Check the last saved time in Profile; offline changes stay on this device until synchronised. An export is a private copy you control, without an automatic import promise.</p>
    </section>
    <section id="accounts" aria-labelledby="privacy-account-title">
      <h2 id="privacy-account-title">Optional accounts</h2>
      <p>If online accounts are offered and you choose one, Supabase processes your email address, account identifier, sign-in/security information and related timestamps to send sign-in codes and maintain your account. Browser storage keeps the session until you sign out or it expires. Never share a sign-in code or session token.</p>
      <p>Connecting a private profile sends its display name, favourite game and profile timestamps to your account. It is not a public player directory. You can use a nickname; do not enter someone else’s private information. Signing in alone does not connect progress. Choose Connect this progress to synchronise supported ordinary, Daily and weekly journey saves, challenge completions and journey keepsakes, achievements, progression, earned cosmetics, favourites, supported appearance/audio choices and genuine play statistics. Conflicting saves require your choice and both alternatives are retained. Earned ownership records are not proof of purchase; commercial entitlements are separate. Shared devices use separate account workspaces. Signing out stops sync and leaves local play available.</p>
      <p>We use this information to provide the optional account/profile service you request, on the basis of performing that service contract or taking steps at your request. We use proportionate security information for our legitimate interests in protecting accounts and preventing misuse. Declining an account does not stop free play.</p>
    </section>
    <section id="collection-showcases" aria-labelledby="privacy-showcase-title">
      <h2 id="privacy-showcase-title">Optional public collection showcases</h2>
      {import.meta.env.VITE_PUBLIC_SHOWCASES_ENABLED !== 'true' ? <p>Public sharing is not enabled in this build. A local visitor preview does not publish your collection.</p> : null}
      <p>A showcase is separate from your private account. Publishing requires you to choose a public display name, select what to share and explicitly confirm. Anyone with its link can view that name and the selected, currently verified star appearance and purchased collections. Email addresses, account identifiers, order details, spending, saved games and private settings are excluded. Search indexing is disabled, and there is no public player directory.</p>
      <p>You can make your showcase private in Profile. This stops future public lookups; it cannot remove copies someone already kept. Account deletion removes the active showcase. The service retains your showcase settings, account link and versioned publication confirmation while the account exists, including when the showcase is private.</p>
    </section>
    <section id="support" aria-labelledby="privacy-support-title">
      <h2 id="privacy-support-title">Contacting us</h2>
      <p>If you email us, we receive your email address, message, any attachments you choose to send and the correspondence needed to resolve your enquiry. Support mail is forwarded through Cloudflare Email Routing to Proton Mail. Ordinary external email is not necessarily encrypted from end to end.</p>
      <p>We use this information to answer your request and keep an appropriate case record: to provide a service you request, meet a legal obligation where applicable, or for our legitimate interests in resolving enquiries and protecting the service. Please send only what is needed. Do not send passwords, sign-in codes, full card details or sensitive personal documents.</p>
      <p>We aim to acknowledge ordinary support within two working days. Privacy-rights requests follow their statutory deadlines, normally one month; if a lawful extension is needed, we will explain it.</p>
    </section>
    <section id="providers" aria-labelledby="privacy-provider-title">
      <h2 id="privacy-provider-title">Providers and transfers</h2>
      <p>Cloudflare delivers and protects the site and routes support email. Supabase provides optional authentication, private database records and server functions. Proton Mail receives support correspondence. Access is limited to authorised operators and providers as needed for these purposes. We may disclose necessary information to comply with law or establish or defend a legal claim.</p>
      <p>The Supabase database is configured in London. Providers and their subprocessors can process information in other countries; a London database does not mean all processing stays in the UK. Proton describes Mail storage in Switzerland, Germany or Norway.</p>
      <p>Cloudflare’s and Supabase’s published data-processing terms include Standard Contractual Clauses with the UK Addendum for relevant restricted transfers. Other destinations may be covered by UK adequacy arrangements. You can read the provider terms below or contact us for information about the safeguards relevant to your information and how to obtain a copy.</p>
      <ul>
        <li><a href="https://www.cloudflare.com/privacypolicy/">Cloudflare privacy policy</a> and <a href="https://www.cloudflare.com/cloudflare-customer-dpa/">data-processing terms</a>.</li>
        <li><a href="https://supabase.com/privacy">Supabase privacy policy</a> and <a href="https://supabase.com/legal/customer-resources/data-processing-addendum">data-processing terms</a>.</li>
        <li><a href="https://proton.me/mail/privacy-policy">Proton Mail privacy policy</a>.</li>
        <li><a href="https://stripe.com/privacy">Stripe privacy policy</a>, <a href="https://stripe.com/gb/legal/dpa">data-processing terms</a> and <a href="https://stripe.com/legal/dta">data-transfer terms</a> for payment processing.</li>
      </ul>
      <p>Provider policies also explain processing for their own security and legal responsibilities. Links to other websites open services with their own privacy practices.</p>
    </section>
    <section id="retention" aria-labelledby="privacy-retention-title">
      <h2 id="privacy-retention-title">How long we keep information</h2>
      <dl className="zp-privacy-retention">
        <div><dt>Local play and exports</dt><dd>Until you remove them, your browser/device clears them, or you delete your own export copy. We cannot remotely erase a copy held only on your device.</dd></div>
        <div><dt>Online account and private profile</dt><dd>While you keep the account. Use Delete account in Profile when available, or contact us. Account deletion removes active account/profile and synchronised progress records; it does not clear local gameplay or every provider security/legal record.</dd></div>
        <div><dt>Ordinary support correspondence</dt><dd>Normally deleted or anonymised 12 months after the case closes. Necessary extracts may be kept longer for an identified legal obligation, unresolved dispute or legal claim, rather than keeping an entire case without a reason.</dd></div>
        <div><dt>Routine application logs</dt><dd>Up to 30 days. Provider-managed security and operational records follow the provider’s stated purposes and retention rules; an incident or legal requirement can justify keeping necessary records longer.</dd></div>
        <div><dt>Operator-controlled recovery copies</dt><dd>Encrypted PC and external-drive copies keep the seven latest verified snapshots, with a 30-day maximum. Disconnected media is processed when it reconnects and is not used as an active customer database. Later deletions are reapplied before restored information is made available.</dd></div>
        <div><dt>Restricted payment-test records</dt><dd>Reviewed for cleanup within 30 days after testing is accepted. A necessary security or dispute investigation can delay removal. Fictitious transactions do not automatically receive real-payment accounting retention.</dd></div>
      </dl>
      <p>We retain only what is needed for the relevant purpose, and restrict records that must remain after a deletion request. Independently held provider records are subject to their own legal responsibilities and policies.</p>
    </section>
    <section aria-labelledby="privacy-payments-title">
      <h2 id="privacy-payments-title">Profile-star payments and confirmations</h2>
      <p><strong>Live checkout is disabled.</strong> Optional profile stars, when offered, cost £2 each and affect only your private profile appearance. Payments are initially for UK residents aged 18 or over who are authorised to pay. These are payer declarations, not independent age or residence verification; Stripe also collects billing details for the GB billing check. Every game, local save, accessibility option and earned reward stays free and independent.</p>
      <p>Stripe hosts checkout and handles billing/card details. Our records contain the signed-in account reference, amount/currency, order and provider references, accepted contract/version/hash, minimal payment/refund/dispute facts, and a frozen full purchase confirmation with its issue time and checksum. Eligibility and immediate-delivery declarations, their version and time are recorded in Stripe metadata. We do not ask for a birthday or identity document, receive full card/security-code details, copy the full billing address into the application ledger, or retain raw webhook payloads.</p>
      <p>We use this information to perform the optional purchase contract, deliver and restore stars, and provide the confirmation. Necessary accounting retention is based on legal obligations. Fraud/security checks, dispute handling and proportionate support records also serve our legitimate interests in a secure, reliable service. Stripe acts as a controller or processor according to the activity, and keeps its own payment, security and legal records.</p>
      <p>Your private Profile provides the complete, fixed purchase confirmation for you to read, save or print. Copies record the original purchase; current refund/dispute status is shown separately. Account access requires online verification. Necessary accounting records are normally kept for at least five years after the relevant 31 January filing deadline, subject to applicable exceptions and holds; routine support normally for 12 months after closure. Minimal purchase and confirmation facts needed for active-star restoration can remain while that purchase and the supported service continue. We review account links after deletion and remove them when no longer needed, subject to the guarded provider-review process. Test records follow the shorter test-retention schedule above. Confirmation copies follow their payment record’s cleanup and account unlinking; we do not add your email or address to the confirmation store.</p>
      <p>Local encrypted backups rotate seven verified snapshots with a 30-day maximum. Account deletion does not issue a refund or erase records that must be retained, and later deletions are reapplied before restored data is exposed. Save confirmations you want to keep before deleting your account. Copies you download are under your control. Read the <a href="/profile-stars/terms/">purchase, refund and support policy</a>; email <a href="mailto:support@adamj.link">support@adamj.link</a> for payment or privacy requests.</p>
      <p>Restricted verification uses Stripe test mode with simulated payments, not real charges. Test participants may still supply a real receipt email. Stripe processes test checkout, receipt and security information; our private test ledger keeps account/provider references, offer, amount, status and event dates, without full card details or raw webhook payloads. See <a href="https://stripe.com/privacy">Stripe’s privacy policy</a>. These tests do not enable public checkout.</p>
      <p>We use these limited verification records for our legitimate interests in checking that payment handling is secure and accurate before any public launch.</p>
    </section>
    <section aria-labelledby="privacy-younger-title">
      <h2 id="privacy-younger-title">Younger players</h2>
      <p>You can play without telling us your name or creating an account. We do not ask for a date of birth, enable public chat or track players for advertising. A local nickname does not need to be your real name. If you are a younger player and need to contact us, ask a parent or trusted adult to help, and avoid sending your school, address or other private details.</p>
      <p>The planned 18+ rule applies to future payments, not to free play. We do not use that rule to claim everyone using the free games is an adult.</p>
    </section>
    <section id="rights" aria-labelledby="privacy-rights-title">
      <h2 id="privacy-rights-title">Your choices and rights</h2>
      <p>Email <a href="mailto:support@adamj.link">support@adamj.link</a> to ask about access, correction, deletion, restriction, objection or portability, where the relevant right applies. You can object to processing based on legitimate interests. Where processing relies on consent, you can withdraw it without affecting earlier lawful processing.</p>
      <p>We may need proportionate information to confirm your identity. Some information may need to remain for a legal obligation or justified claim; we will explain any relevant limit. We do not make solely automated decisions about you with legal or similarly significant effects.</p>
      <p>You can complain to the <a href="https://ico.org.uk/make-a-complaint/">Information Commissioner’s Office</a> without first completing our support process.</p>
    </section>
    <section aria-labelledby="privacy-changes-title">
      <h2 id="privacy-changes-title">Changes to this notice</h2>
      <p>We will update this page when our practices change and revise the date above. Material changes, including any future cloud saves or live purchases, will be explained before the changed feature is offered.</p>
    </section>
  </div>
  <footer className="zp-privacy-footer"><a href="/">Back to Games →</a><a href="mailto:support@adamj.link">Contact us</a></footer>
</article>
