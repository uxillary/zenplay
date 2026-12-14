# Saved jewel looks and focused collection browsing

Owner asked to continue the profile development path on 14 December. This local
milestone follows [the profile studio](PROFILE-STARS-STUDIO-20261214.md). It keeps
the existing cute artwork, 20 forms, thresholds and £2 unit price.

## Player experience

- Three named slots remember a star form, display setting and accent preference.
  Save an unlocked preview or the current look, rename it, replace it, remove it
  or wear it later. Earned emblems remain independent. Saving a no-star free
  profile is supported; buying a star is not required for the lookbook.
- Names and choices live in the existing account/provider-mode preference on this
  device. There is no cloud-sync, publication or sharing action. Existing saved
  preferences migrate with an empty lookbook. Malformed and duplicate slots are
  discarded; names are length-limited and control characters are normalised.
- Wearing a remembered look requires a fresh verified count sufficient for both
  its form and setting. After a refund, an unavailable look stays as a labelled
  memory with its Wear button disabled. Restoring a sufficient verified count
  makes it available again without creating a new purchase reveal.
- Wearing a no-star look hides only the badge; collection ownership is retained.
  Wearing an owned jewel look explicitly shows its badge again. Save/rename/remove
  storage failures report failure rather than claiming the change was saved.
- The expanded collection has chapter controls and All/Unlocked/Favourites views.
  Empty selections have a clear reset. Each chapter's completion count still uses
  its complete five-form set, so filtering down to one favourite cannot make a
  completed tray appear incomplete.
- Profile-card downloads now respect badge visibility. A free/no-star card uses
  the profile initial and chosen display rather than embedding a hidden jewel.
  Unicode names are truncated by complete characters and all name/emblem text is
  escaped for SVG. Downloads remain opt-in and entirely local.

## Scope

No financial handler, price, order contract, SQL, payment-provider setting,
analytics, remote operation or live activation was changed by this milestone.
Stored looks choose appearances; they never prove purchase or grant ownership.
The existing named hosted-rollout and G11/G12 approval scopes remain separate.
Physical-device acceptance and real volunteer sessions remain outstanding.

## Verification

New evidence belongs in `evidence/profile-stars-lookbook-20261214/`. The browser
fixture uses real request/read/signed-event handlers with synthetic local payments
and game progress. It covers the previous studio scenarios plus free-look saving,
named slots, rename/replace/remove, account isolation, actual refund disabling,
restoration, failed device storage, filters and free-card downloads. It does not
claim a real player session, real payment or hosted acceptance.

Run `node --experimental-strip-types scripts/verify-star-lookbook.mjs` for the
affected browser scenarios. Existing financial/database evidence is retained;
there is no backend migration to rehearse for these local preferences.

## Completed validation and integration

392 unit/function tests, typecheck and scoped lint passed. All 25 affected browser scenario groups passed, including the actual no-star SVG download, storage failure, account isolation and a real signed-fixture refund disabling a saved look. All eight permanent Solitaire design checks passed with extra captures disabled. Existing 320/390/768/1440 reflow and reduced-motion checks were retained.

Shared-workspace profile-hub work landed during this milestone. Preference/visibility changes now notify that hub immediately using its existing local storage-event mechanism; its earned emblem keeps the common class and an accessible label. The new no-index showcase metadata branch received its required null canonical value, and the SSR/tooling TypeScript project now includes Vite client types for the imported privacy page. No publication switch was enabled.

Checkout navigation now uses a separate identity/offline revision: an ordinary focus-triggered ownership refresh cannot discard a valid checkout URL, while sign-out/account changes and offline events still invalidate it. The local fixture delays checkout by 400ms and explicitly triggers focus to exercise that race. Browser pointer targets wait for inventory layout and are centred before interaction, rather than relying on the former shorter profile layout.

The ordinary client output encountered a shared Windows dist/icons lock during parallel development. The same production SSR/prerender/PWA build passed with client output isolated at node_modules/.tmp/star-lookbook-production-20261214. This is build validation, not publication or a claim about another task's dist output. The default npm run test:profile-stars now runs the latest lookbook regression.

[Lookbook desktop](evidence/profile-stars-lookbook-20261214/lookbook-desktop.png) · [Lookbook phone](evidence/profile-stars-lookbook-20261214/lookbook-phone.png) · [Collection browser](evidence/profile-stars-lookbook-20261214/collection-browser.png) · [Verification](evidence/profile-stars-lookbook-20261214/verification.json). Earlier milestone evidence is unchanged; a disclosure-click diagnostic from the integration investigation is retained separately.
