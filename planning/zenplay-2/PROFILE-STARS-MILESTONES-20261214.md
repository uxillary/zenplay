# The next transformation and its unlock moment

The owner requested a more special next-stage experience with a simple visual
profile. This local follow-up keeps the three-view studio and existing 20 forms.

## Player experience

- One visual journey pairs the current collection form with the next form. A
  short gold progress line measures this particular interval, rather than all
  stars since zero. The exact remaining stars and £2-per-star cost stay visible.
  Preview moves focus to the existing signature portrait; it does not equip it.
- A different pinned destination stays in a compact row beneath that journey.
  Completed pins do not label the next automatic destination as pinned. At 100
  stars, a final Celestial vignette acknowledges all 20 collected forms without
  inventing another transformation.
- A verified stage unlock receives a larger, centred before/after portrait and
  its existing form story. Other crossed forms appear as small jewels; long lists
  are capped visually with an accurate remaining count. A newly included display
  appears as a coloured swatch with its name and unlocked label.
- Intermediate purchases show their actual extra gold light marks, with no claim
  of a new form. Additions after 100 increase the count only. Existing Wear, Keep
  current look, optional chime and Done actions remain; sound is never automatic.
- The reveal heading receives focus once. Motion remains a single soft settling
  effect, disabled under reduced motion. No new drawers, modal steps or permanent
  profile sections were added.

## Honest receipt boundaries

The display-only reveal model now caps attribution at the recorded before count
plus this receipt's quantity, rather than attributing concurrent account additions
to the same receipt. Its quantity must be within the existing 1–25 checkout limit.
The pending quantity must match the verified payment amount. Existing paid-status,
confirmation, account, pending-session, time-window and consumed-receipt checks
remain in force.

A refreshed refund or invalidated receipt clears an open reveal, even when it has
not been dismissed. A later restore or success replay cannot resurrect it. These
changes concern presentation; financial handlers, ownership projection, prices,
server contracts and migrations are unchanged.

No hosted configuration, publication or sale activation is included. G11/G12 and
actual player/device acceptance remain separate. Automated checks do not establish
purchasing incentives or a psychological response.

## Verification

New evidence belongs in `evidence/profile-stars-milestones-20261214/`. The extended
`scripts/verify-star-milestones.mjs` retains the previous local simulated purchase
flow and adds interval progress after a refund, focus-safe previews, multi-form
and included-display reveals, a real intermediate light-mark purchase, refund
invalidation while a reveal is open and rejection of a tampered pending quantity.
Pure tests cover first/final intervals and concurrent-purchase attribution.

406 unit/function tests, TypeScript and scoped lint passed. All 41 affected browser
scenario groups passed, including existing saved looks, no-star cards, portrait
feedback, account isolation, checkout idempotency and refund fallback. Three new
screenshots were inspected; responsive checks cover 320/390/768/1440px.
The production SSR/prerender/PWA build passed with client output isolated at
`node_modules/.tmp/star-milestones-production-20261214`. All eight permanent
Solitaire design checks passed with extra captures disabled. The current
`npm run test:profile-stars` runs this extended regression; earlier evidence and
scripts remain intact.

[Amethyst unlock](evidence/profile-stars-milestones-20261214/amethyst-unlock-desktop.png)
· [Next transformation](evidence/profile-stars-milestones-20261214/next-transformation-phone.png)
· [New light mark](evidence/profile-stars-milestones-20261214/new-light-mark-phone.png).
