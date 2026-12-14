# Gem portraits and a little moment of ownership

The owner asked to make stars feel more special and rewarding while keeping the
profile visual and simple. This local milestone follows the flat visual studio.

- The existing 20 gems have soft portrait lighting drawn from their established
  individual accent colours. A fine circular mount frames larger portraits in
  the signature display, inline inspector and verified purchase reveal. Original
  assets and the cute 32px profile badges are unchanged.
- Portrait lighting settles once on entry. There is no looping sparkle, automatic
  sound or new interaction mode. Reduced motion disables the settling effect;
  forced colours retain an outline without depending on glow.
- Wearing from an inspector now leaves a compact visual confirmation in that
  jewel's tray. It shows the actual worn gem and display with nearby Undo. Focus
  moves to its status, rather than returning to a card without visible feedback.
- A single confirmation follows the selected studio view. If its jewel is no
  longer in a filtered or collapsed gallery, the confirmation remains accessible
  below the tray list. Style and Saved looks use the common feedback position.
- Undo updates the confirmation to the restored appearance. Quiet profiles use
  the player's initial rather than a purchased jewel; unverified/offline states
  show a reconnect message and no claimed owned portrait. Account changes discard
  the feedback. Failed saves do not produce a new success confirmation.
- Dismissing the confirmation returns focus to its jewel or the selected studio
  tab. The three-view layout remains flat and there are no additional drawers.

£2 pricing, form thresholds, real ownership, free earned emblems and one-time
verified purchase reveals retain their existing rules. No financial handler,
migration, remote operation, publication or sale activation is included. Real
player/device acceptance and G11/G12 remain separate.

Evidence belongs in `evidence/profile-stars-portraits-20261214/`. The extended
`scripts/verify-star-portraits.mjs` retains the previous local request/read/signed
event flow and adds all-20 portrait colours, reduced motion, actual wearing/Undo
portraits, confirmation placement, offline state, dismissal and responsive checks.
All payments remain loopback simulations; these checks do not measure purchasing
incentives or prove a psychological response.

## Completed validation

404 unit/function tests, TypeScript and scoped lint passed. The production
SSR/prerender/PWA build passed with client output isolated at
`node_modules/.tmp/star-portraits-production-20261214`. All 37 affected browser
scenario groups passed. Existing checkout/refund, account isolation, no-star
downloads, saved looks and Undo scenarios remain in the regression.

New checks confirm 20 distinct portrait colours, one settling iteration, no
portrait animation under reduced motion, actual worn/restored artwork in the
confirmation, status focus, no owned portrait while offline, one confirmation
across view changes, collapsed-gallery fallback and dismissal focus. Existing
32px badge width and ownership checks still pass. Reflow was checked at
320/390/768/1440px without adding extra review captures.
All eight permanent Solitaire design checks passed with extra captures disabled.
The [verification record](evidence/profile-stars-portraits-20261214/verification.json)
and logs record local automated evidence; actual player/device acceptance is open.

[Opal inspection](evidence/profile-stars-portraits-20261214/opal-inspection-desktop.png)
· [Made yours on phone](evidence/profile-stars-portraits-20261214/made-yours-phone.png)
· [Signature portrait](evidence/profile-stars-portraits-20261214/signature-portrait-desktop.png).
The current `npm run test:profile-stars` runs this extended regression. Previous
scripts and evidence remain intact.
