# Evolving decorative profile stars — 12 December 2026

**Twenty-stage follow-up:** the owner liked the compact implementation and selected **20 stages**. The gallery now extends the original Amber/Emerald/Nova anchors with seventeen new artworks and explicit milestone costs. [Current 20-stage delivery and proposed schedule](PROFILE-STARS-20-STAGES-20261212.md). The three-stage implementation and evidence below are retained as history; £2 per star and the local-only commercial boundaries remain.

**Implemented locally:** the owner requested implementation and set the price at **£2 per star**. Profile now has a 32px no-fan gemstone badge, three transparent artwork assets, appearance previews, optional badge hiding and a repeatable local purchase test. Run `npm run preview:profile-stars`, then open **http://127.0.0.1:5193/profile/**. Use an `@example.test` email and code `123456`; the simulator sends no email, takes no card details and moves no money. Its account/payment data disappears when stopped. The regular public build hides this pilot. No hosted services, migration or live configuration were changed.

The owner clarified the intended product: people buy decorative stars for their profile; the displayed star evolves as they own more, using eBay stars as a visual-progression analogy. This is the intended direction for this feature. The Meadow frame is an earlier test of the payment plumbing, not a substitute for it.

[Original interactive visual concept](profile-stars-preview.html), preserved as the first study. Its five SVG stages and example totals are historical exploration; the subsequent chosen visual direction below takes precedence. Names and thresholds remain provisional.

## Chosen visual direction — owner selection, 12 December

The owner selected a mix of A (Jewelled Celestial) and C (Prestige Enamel), then accepted **option 1 — No fan** from [the backing comparison](evidence/profile-stars-selected-20261212/backing-comparison.png). Use luminous gemstone facets, a sculpted champagne-gold setting, deep enamel accents and a delicate orbit with tiny satellite gems at the evolved stage. Keep a recognisable five-point star as the main silhouette. The chosen option is the **left-hand star** in that comparison; the halo and short-ray alternatives are unselected.

The owner clarified that the large concept render should become a **cuter, small on-site badge**. Proposed inline size is 24–32 CSS px beside the player name, with simplified facets, lighter edging and a delicate orbit that reads at small sizes. A larger collection/reveal view may retain more material detail. Exact site size and small-scale artwork still need an actual profile rendering; the large concept is direction acceptance, not acceptance of a finished production asset or rendered UI.

The comparison is generated concept artwork, preserved unchanged for reference. It is not a transparent, isolated production sprite.

## Product behaviour

- Stars are permanent profile decoration accumulated through explicit purchases. The badge evolves from the verified number currently owned, not account age, logins or a streak. No decay from time away.
- Display one evolving badge and the star total beside the profile identity. Cosmetic visibility can be optional. Profiles are currently private; a public profile/directory is separate scope.
- Buy more stars to add to that total. Stars are not spent on games, hints or equipment. No gameplay benefits, rankings, chance outcomes or purchase prompts during play.
- Keep purchased stars independent of earned rewards, library favourite stars, save imports and cloud-save sync. Signed server payment facts must determine ownership and quantity; a browser preview or local count cannot grant stars.
- A real implementation needs repeatable quantity purchases and verified count recomputation after refunds/disputes, including duplicate and out-of-order events, account restoration and account isolation. The one-frame entitlement cannot stand in for a quantity ledger. Count active owned quantities rather than refunded historical spend; exact partial-refund allocation needs a defined product/refund policy before implementation.

## Current scope and next gate

The initial standalone study is preserved. The subsequent owner instruction authorises local implementation; the £2 unit price is owner-set. This does not activate live sales or introduce a broader currency system. Meadow remains available in its existing simulator; the star-specific simulator focuses Profile on stars.

Current provisional thresholds are **Amber at 1, Emerald at 5, Nova at 10**. The stages are explicitly labelled as examples in the interface and need owner review at actual scale. Each checkout buys exactly one £2 star. There are no bundles, discounts, random outcomes or expiry. Online verification is required; offline/sign-out/failure clears the badge until fresh verification. The local test terms suspend only the star associated with a refunded/disputed payment, preserving the rest of the collection; crossing a threshold backwards changes the badge accordingly.

The existing checkout/read/signed-webhook handlers and Supabase browser SDK are exercised through the volatile loopback simulator. A server-side projection counts unique £2 paid test records for the authenticated account across its complete ledger, independently of the displayed payment-history page. Repeated payment events do not add stars. Concurrent unfinished requests share the reserved checkout; a later purchase can add another star. The browser stores only an account-scoped visibility preference, never an ownership count. Game saves, earned rewards and favourite-game stars are untouched.

**Next live gate:** owner review of the actual small badges/stages and purchase presentation, product/refund/offline qualification, then separately authorised hosted quantity persistence/projection, repeat-purchase reservations, provider product/price setup and real test-mode acceptance. The deployed one-frame entitlement projection cannot represent quantities. Hosted checkout rejects the star offer by default; the public build suppresses the pilot. No real Stripe star purchase, persistent hosted star entitlement, live sale or cross-device hosted restoration is claimed by the local simulation.

## Artwork and implementation evidence

Original transparent PNGs and the built-in image-generation brief are preserved in [artwork provenance](../../assets/source/profile-stars/v1/provenance.json). Three proportionally resized 320px WebP assets total approximately 84KB and are used at 32px beside the name, 52px in the evolution chooser and 86–108px in the detail preview. The star is never backed by a fan. Short entrance motion respects reduced motion; stage names and star totals communicate appearance independently of colour.

[Actual phone Profile](evidence/profile-stars-implementation-20261212/profile-phone.png), [desktop Profile](evidence/profile-stars-implementation-20261212/profile-desktop.png), [seven purchase/browser scenarios](evidence/profile-stars-implementation-20261212/browser-checks.json). These include signed fixture payment/replay/refund, concurrent repeat purchase, account isolation/restoration, hidden-badge persistence, offline/reconnect, reduced motion, dark palette and 320/390/768/1440px reflow. A failed first test attempt retained the previous email when switching accounts; the fixture now selects the old input before typing, and the complete rerun passed.

Commands: `npm run preview:profile-stars`, `npm run test:profile-stars`. The £2 star offer is guarded by a server dependency that is enabled only by this loopback fixture, plus development/simulation flags on the UI.

### Implementation verification

- **350 unit/function tests passed**, including the new quantity, stage-boundary, default-denial and account-scoped read checks.
- **TypeScript, full lint and production build passed.**
- **New star browser suite: seven scenarios passed**, with two actual Profile captures.
- **Existing Meadow purchase browser suite: eight scenarios passed**; evidence is under this milestone's `meadow/` folder.
- **Permanent Solitaire design suite: eight checks passed**, including native drag/undo/cancel and independent appearance choices; evidence is under this milestone's `solitaire/` folder. Extra captures were disabled.
- **Actual production-build browser guards passed:** star UI/checkout remain hidden and a forged star query cannot grant a badge; no uncaught exceptions. See [production guards](evidence/profile-stars-implementation-20261212/production-guards.json).
- **Support browser suite remains unconfirmed:** first attempt navigated away before sign-out completed; the test now waits for the signed-out email form. Its complete rerun hit `CDP timeout Runtime.evaluate` during the browser run. Both attempt logs are retained. The support handler's unit tests passed; no complete support-browser pass is claimed for this milestone.

The first star browser attempt retained an earlier email when switching accounts; selecting the input before typing fixed the test interaction, and its complete rerun passed. Physical-device, screen-reader, real provider delivery and hosted quantity checks remain separate from these browser/loopback results.

## Original study verification (historical)

Actual Edge desktop and phone captures are preserved in [new milestone evidence](evidence/profile-stars-20261212/desktop.png), alongside the [phone view](evidence/profile-stars-20261212/phone.png) and [preview checks](evidence/profile-stars-20261212/checks.json). Quantity boundaries including zero, preset/touch selection, 320/390px reflow and reduced motion passed. The required `npm run test:solitaire-design` was attempted with separate evidence output and extra captures disabled; it failed with `CDP timeout Runtime.evaluate`, with Vite dependency-scan/server-restart errors during startup. No Solitaire regression pass is claimed. No application source or shared styles changed.
