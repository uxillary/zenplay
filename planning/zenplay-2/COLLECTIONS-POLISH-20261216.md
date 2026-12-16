# Personal Collections — visual polish, 16 December 2026

Owner requested a visual-first refinement using a show-don't-tell approach. The local Collections page now presents the existing eight accessories as a display cabinet, with a layered artwork cover, small collection tally, framed previews and clear Collected / In use / To discover seals. In-use objects also have a distinct outline, so state is not communicated by colour alone.

“On your table” shows each equipped accessory or a representative free-appearance illustration. Filters carry actual counts. The phone gallery uses two columns; compact artwork and controls keep the objects visible together. Locked objects open “How to collect”; requirements, eligible play links and full ownership details remain in the existing modal. Empty filters now have an illustration and a direct way back to accessories. Journey keepsakes retain their existing artwork and routes in a framed section.

Changes are scoped to `RewardCollections.tsx` and its new `collection-gallery.css`. The reward catalogue, requirements, ownership receipts, equipment service, free appearances and live game material/card geometry are unchanged. Browsing does not write progression. The current preview retains the user's existing collection; all seeded test records use a disposable browser profile.

## Verification

- Eleven existing reward/progression unit cases, relevant ESLint and the production build passed.
- All eight permanent Solitaire design groups passed without new captures: [results](evidence/collections-polish-20261216/solitaire/results.json).
- Production SEO/static verification passed for all 58 documents and final precache revisions.
- Desktop, phone gallery and phone detail captures were inspected in [new evidence](evidence/collections-polish-20261216/). Responsive checks cover 320–1440px, enlarged text through 400%, contrast, forced colours, keyboard modal/focus and exact game saves.
- [Existing rewards browser acceptance](evidence/collections-polish-20261216/checks.json) passed all nine groups and seven layouts: visual states/filters, migration, exact save preservation, native details/focus, equipping actual materials, real offline unlock/deduplication, offline reload, defaults/reset and development-fixture isolation. Three captures, no runtime exceptions.

The broader acceptance run exposed an unrelated cache-install blocker: the existing Google ownership-verification HTML was included in Workbox's app precache, but the local preview intentionally returns 404 for unknown HTML routes. That file now stays online-only, excluded with `google*.html`; the verification file and its production availability are preserved. The browser harness also waits for the first offline installation before deliberately blocking an artwork request, and supports an isolated candidate output directory and selected captures.

The revised page is open at the same local preview origin, with the normal update flow applied and existing collection count retained. No Git commit, push or hosted publication. Physical-device and owner/release acceptance remain open.
