# Profile and star showroom — 12 December 2026

The owner requested continued implementation and a more desirable profile/star experience. This local refinement builds on the approved cute 32px no-fan direction and twenty-form collection, keeping **£2 per star** and the existing purchase/ownership rules.

## Player experience

- A forest-green personal card makes the player's local name and actual equipped star the first things on the page. The completion count comes from existing local game statistics; favourite-game details use the existing local profile. No history or achievements are fabricated.
- A dedicated jewel display presents the current or previewed form. **Try it beside your name** shows the selected artwork at the actual 32px badge size, labelled Preview. All twenty forms can be tried; this never equips or grants an unowned star.
- The next-form preview retains the exact remaining count and cost. A gold **Get/Add one star · £2** control leads to the existing explicit checkout declarations and consent; the price stays visible alongside it. Guest players instead get a clear sign-in link that focuses the account form.
- Account controls and local details sit in a secondary desktop column and follow the collection on phones. The older application wrapper is widened only when it contains this development pilot. Free name editing is available from the personal card; saving returns focus to that card and immediately updates the try-on preview.
- The star-specific simulator now suppresses deferred cloud-save integration and shows truthful device-local progress copy. This is a fixture option; the separate continuity regression harness keeps its existing functionality. Production cloud-save availability is unchanged.

No new artwork, financial handlers, star-price/quantity rules, migrations, hosted configuration, live activation or public deployment were added. All twenty previous assets and thresholds remain; the exact schedule still awaits owner review. Production hides the new showroom. The ordinary non-pilot profile retains its existing account ordering and name fallback.

## Preview and evidence

Run `npm run preview:profile-stars`, then open `http://127.0.0.1:5193/profile/`. Use an `@example.test` email and code `123456`. This is a volatile local account/payment simulator: no email, card details or real charges. Data disappears when stopped.

[Final desktop](evidence/profile-stars-profile-20261212/profile-desktop.png) · [Final phone](evidence/profile-stars-profile-20261212/profile-phone.png). Both show ten server-verified **simulated** stars, a real 32px Nova badge and the next-form £4 cost. The initial narrow-layout captures are retained separately in this new evidence folder; earlier milestone evidence is preserved.

## Verification

- **12 focused unit tests**, TypeScript/production build and scoped lint passed.
- **10 star browser scenarios passed**, including all twenty try-on previews without ownership grants, price labels, sign-in focus, free name creation/focus return, repeated/duplicate purchases, exact quantities, refunds, account isolation, hiding/restoration and offline/reconnect. Expanded gallery, two-column profile, 320/390/768/1440px widths, enlarged text, dark palette and reduced motion passed.
- **10 existing account/continuity browser regressions passed**, including save retention, independent Daily data, conflict choices, offline writes, expired auth, account switching and deletion. The continuity harness remains independent of the star simulator's deferred-sync setting.
- **Eight permanent Solitaire design checks passed**, with extra captures disabled.
- The actual production browser confirms the showroom/badge are hidden, forged query parameters grant nothing and there are no uncaught exceptions. [Production guards](evidence/profile-stars-profile-20261212/production-guards.json).

An early run clicked the sign-in CTA while account loading was incomplete; the test now waits for the email form, and the CTA can focus the account heading during loading. Shared-cache/startup stalls were bounded by stopping those attempts; isolated caches and disabled test hot reload produced the complete passing runs. Purchase step logging is retained. Cache/hot-reload changes affect only test tooling, not the regression assertions. Final [browser checks](evidence/profile-stars-profile-20261212/browser-checks.json) and [consolidated results](evidence/profile-stars-profile-20261212/verification.json) are in the new milestone folder.

Physical-device/assistive-technology and owner visual acceptance remain separate. Hosted star quantities/provider fulfilment and live commercial qualification retain the [earlier boundaries](PROFILE-STARS-20261212.md); this design work does not authorise public sales.
