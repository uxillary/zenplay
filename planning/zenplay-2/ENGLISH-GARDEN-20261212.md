# First collection — English Garden

**Current decision:** the owner selected **£4 once**, and the approved hosted test
purchase/refund is now complete. [Delivery and evidence](ENGLISH-GARDEN-HOSTED-20261212.md).
The £6.99 amounts below preserve the original proposal; current preview and test
Checkout use £4. Live sales remain disabled.

**Local purchase follow-up:** the owner's “next please” advances the next local
step. [One-bundle checkout/equipment delivery](ENGLISH-GARDEN-BUNDLE-20261212.md)
adds a separate simulator with an actual playable Solitaire board. This original
artwork-only preview and its storage-free behaviour remain unchanged.

12 December 2026. The owner asked to work towards the proposed optional £6.99
collection model. This delivery makes the first offer concrete for visual review;
it does not approve the appearance, final price or live sales.

## The first offer

**English Garden**, proposed **£6.99 once**, combines a botanical Solitaire card
back, matching garden-green table material and botanical profile frame. Original
SVG stems, leaves and flowers are authored in `src/collections/gardenArtwork.ts`
and the scoped preview CSS. No purchased stock or external artwork is used.
This is an original vector design study; owner artwork acceptance and commercial
qualification are still required. It is not a finished licensed premium pack.

The review uses the actual `CardView` renderer with Classic Simplified faces,
approved vertical indices and court crop. Only surrounding materials change.
Standard/Garden comparison, table/profile views, High Contrast and Large Print
are local React state. The same sample cards remain in both appearances; the
table is an appearance sample rather than a playable hand. High Contrast removes
decorative materials. The sample profile initial is illustrative, not player data.

Core games, accessibility, hints, Undo, local saves, free/earned accessories and
offline play remain free. Do not repackage existing free artwork or sounds as paid.

## Review

Run `npm run dev -- --host 127.0.0.1 --port 5175` and open
`http://127.0.0.1:5175/dev/english-garden/`.

The preview is development-only and noindex. Its disabled offer control says it is
not on sale. There is no public navigation entry, product record, Checkout, payment
provider call, entitlement grant, database write, persisted preference or change
to gameplay. The dynamic import and inline artwork/CSS are excluded from production.
No existing commercial service is changed. Existing local work is preserved.

## Bounded route to the first sale

1. **Review this collection:** accept or revise the actual artwork and contents;
   decide whether the three visible pieces justify the proposed £6.99. Do not
   build a multi-collection shop before this first offer feels worth buying.
2. **Integrate one bundle locally:** one server-qualified product grants its three
   cosmetic components. Reuse the existing ledger, restoration, refund/dispute
   projection and duplicate-checkout work. Equipping must leave the exact hand,
   face mode, print and accessibility settings intact. Preview is never ownership.
3. **Settle offline ownership before implementation:** an installed paid appearance
   should not disappear merely because the connection drops. Agree a bounded
   verified local cache, account-switch handling, reconnect checks and removal
   after refunds. The existing online-only Meadow pilot is groundwork rather than
   a finished policy for paid in-game materials.
4. **Test one real bundle in provider test mode:** ownership/equip, account
   restoration, unfinished/duplicate Checkout, refund/replay, offline/reconnect
   and preservation of existing free/earned equipment. Reuse current services;
   no paid infrastructure is needed for this review.
5. **Qualify and authorise live release separately:** final price/product,
   commercial artwork rights, published purchase/refund/support information,
   tax/territories, live settings/receipts and actual purchase acceptance remain
   part of the existing commercial release gate.

Add gifting after the first collection can be bought, restored and supported
reliably. New Mahjong decoration, recorded ambient audio, puzzle books,
subscriptions, personalisation and more collections are deferred. No scarcity,
countdowns, currency, gameplay purchase prompts or promised future content.

## Evidence

New captures and checks belong in
`evidence/english-garden-20261212/`. Run the focused
`node scripts/verify-garden-preview.mjs` after the production build, alongside the
permanent Solitaire design regression and relevant existing checks. Historical
captures must not be overwritten.

Verified locally:

- 331 application/function tests and six Solitaire artwork pipeline tests pass.
- TypeScript project build, full lint and production build pass; production
  precaches 366 entries. The first build had a transient missing-file warning;
  the completed rebuild and SEO/worker checks pass.
- All eight permanent Solitaire design groups pass. One initial browser run
  reached a lazy-loading placeholder; the completed rerun passes without changes
  to the game or historical test runner.
- All-eight-game browser checks pass, including responsive shells, touch,
  persistence, modal interaction, offline reload/play and the offline catalogue.
- SEO checks pass for 29 distinct HTTP page documents, aliases, 404s,
  sitemap/robots, private routes and final service-worker HTML revisions.
- Four focused preview groups pass: 320/390/768/1440 layouts, all sample cards
  within the board, 200% text reflow, comparison/profile/readability controls,
  no storage/database/provider writes, and production exclusion/404.

Actual final desktop and phone captures were inspected. Earlier exploratory
captures in this new milestone folder remain as intermediate evidence; use the
`*-final.png` captures for review:

![English Garden desktop preview](evidence/english-garden-20261212/collection-desktop-final.png)

[Phone preview](evidence/english-garden-20261212/collection-phone-final.png) ·
[Profile preview](evidence/english-garden-20261212/profile-phone-final.png) ·
[Focused checks](evidence/english-garden-20261212/checks.json) ·
[Solitaire checks](evidence/english-garden-20261212/solitaire/results.json) ·
[Gameplay checks](evidence/english-garden-20261212/gameplay/checks.json).

The short-lived review server worked inside the isolated verification run.
A separately started persistent server could not be reached from another command;
the captures are the verified review surface. Use the command above to run the
interactive preview in a local terminal.

This scoped local follow-up does not close earlier owner/device gates or
authorise ZP12, public deployment, live payments, migrations or commit/push/merge.
