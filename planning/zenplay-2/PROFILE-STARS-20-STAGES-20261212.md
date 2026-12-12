# Twenty profile-star forms — 12 December 2026

**Profile refinement follow-up:** the owner subsequently requested a more desirable profile/player experience. The [profile showroom delivery](PROFILE-STAR-SHOWROOM-20261212.md) adds a personal card, actual-size name previews, clearer purchase/sign-in controls and a secondary account column, with fresh browser captures. The artwork, £2 unit price and proposed twenty-stage schedule below are preserved.

The owner liked the compact implemented badge, asked for many more stages to encourage star purchases, and selected **20 stages**. The price stays **£2 per star**. This follow-up extends the existing local pilot; it does not activate live payments or alter financial/ownership rules.

## Visual and purchasing experience

- Twenty original gemstone forms, with seventeen new transparent artworks. Amber, Emerald and Nova keep their original art and 1/5/10-star thresholds.
- Every early purchase through six stars reveals a different form. Later forms introduce richer crystal, pearl, diamond and celestial detail while preserving the cute five-point star, gold setting and no-fan silhouette.
- The 32px profile badge remains the main display. A compact three-form chooser sits beside the collection experience, with **See all 20 stars** opening the full gallery inline. Every form can be previewed without purchase.
- The next-form card shows the actual remaining star count and additional cost. At 10 stars, Moonstone is two more stars / £4 away. At the final form the card explicitly says all 20 forms are reached; additional stars do not promise another form.
- The purchase control sits before the expandable gallery. Each checkout still buys exactly one £2 star, with the existing explicit declarations/consent and server verification.
- The gallery shows each threshold and its full £2-per-star total. No time limit, expiring progress, random outcomes, invented rarity, scarcity, competitive rank or gameplay advantage is introduced.

## Proposed milestone schedule

The owner chose the stage count and unit price. The exact names, artworks and thresholds below are proposals for visual review, not separately accepted live terms. The twentieth form is at 100 stars / £200 total. There is no automatic purchase or minimum spending commitment.

| Form | Stars | Total at £2/star |
| --- | ---: | ---: |
| Amber | 1 | £2 |
| Rose Quartz | 2 | £4 |
| Peridot | 3 | £6 |
| Aquamarine | 4 | £8 |
| Emerald | 5 | £10 |
| Garnet | 6 | £12 |
| Opal | 8 | £16 |
| Nova | 10 | £20 |
| Moonstone | 12 | £24 |
| Amethyst | 15 | £30 |
| Sapphire | 18 | £36 |
| Tourmaline | 22 | £44 |
| Aurora | 26 | £52 |
| Solstice | 30 | £60 |
| Starlight | 35 | £70 |
| Eclipse | 40 | £80 |
| Nebula | 50 | £100 |
| Supernova | 60 | £120 |
| Polaris | 75 | £150 |
| Celestial | 100 | £200 |

## Assets and review

[Exact prompts, generated sources and derivations](../../assets/source/profile-stars/v2/provenance.json). The three v1 originals remain unchanged. New PNG originals are preserved in `assets/source/profile-stars/v2/`; the seventeen new 320px WebP assets total 486,538 bytes. All twenty production artworks together total approximately 570KB. Alpha transparency is verified before conversion; proportional resizing preserves the original art.

Use `npm run preview:profile-stars`, then open `http://127.0.0.1:5193/profile/`. Sign in with an `@example.test` email and code `123456`. The loopback simulator sends no email and takes no real money; its data disappears when stopped.

New evidence is isolated in `evidence/profile-stars-20stages-20261212/`. Earlier three-stage captures and verification remain historical evidence. The prior [implementation and commercial boundaries](PROFILE-STARS-20261212.md) still apply: hosted/default checkout rejects this pilot, production hides it, and any real hosted quantity projection/provider setup or live publication requires its separate qualification and approval.

## Verification

- Six focused stage/purchase-model tests passed. TypeScript/production build and scoped lint passed.
- Nine star-browser scenarios passed, including all twenty image loads/previews and milestone costs, duplicate/repeated purchases, server-derived totals, refund removal and correct stage fallback (9 stars now shows Opal), account isolation/restoration, optional visibility and offline/reconnect.
- The full gallery fits 320/390/768/1440px widths. Reduced motion and dark palette checks passed. Exactly two final visual evidence files are retained: [full collection](evidence/profile-stars-20stages-20261212/collection-desktop.png) and [actual phone Profile with next-form and purchase controls](evidence/profile-stars-20stages-20261212/profile-phone.png). The gallery image uses a guest preview; the phone uses ten verified simulated stars.
- Permanent `test:solitaire-design`: all eight checks passed, extra captures disabled. The actual production-build browser guard confirms the pilot remains hidden and forged query parameters cannot grant a badge.
- The first browser run stalled during startup and was stopped. The successful rerun uses an isolated dependency cache and disables hot reload; optional cache configuration is forwarded only by the local fixture. Its progress and complete results are recorded in [browser log](evidence/profile-stars-20stages-20261212/browser.log) and [checks](evidence/profile-stars-20stages-20261212/browser-checks.json). No new provider, database, payment or earned-reward logic was changed.

Owner review of the artwork and exact milestone schedule remains open. Physical-device and hosted/live commercial acceptance are separate gates.
