# Achievement Cabinet refinement — 16 December 2026

The owner requested more visual-first Personal Collections polish while viewing Achievements. This extends the previous accessory-gallery work to the cabinet.

- A layered emblem cover uses actual collected pieces first; uncollected artwork keeps its etched state.
- “Yours to keep” highlights up to three genuinely collected emblems, with direct inspection and a Collected filter shortcut when more are available.
- Five framed shelves have clear headings, collection tallies and small visual count marks. Every original emblem remains in its original category/order, with a stable catalogue number.
- Collected emblems sit on forest-green mounts with brass edges and check labels. Discoverable emblems retain their etched artwork, lock labels and actual progress. These states also use text and outlines.
- Phone layouts keep two objects together, and the collected strip wraps at enlarged text sizes. Empty filters have an illustration and a return action. Cabinet details retain full rules, evidence, dates and native modal/focus behavior.
- Accessory details now show each full requirement once, removing the repeated short paraphrase.

Presentation changes are scoped to `PersonalCollection.tsx`, `cabinet-polish.css` and the single accessory detail line. Journal layout, all 27 achievement requirements, ownership, equipment, session receipts, saves and Solitaire geometry are unchanged. Browsing does not create records or grant progress.

## Verification

Build and relevant ESLint passed. Seven existing collection/presentation unit cases passed. The [existing real-browser collection suite](evidence/cabinet-polish-20261216/checks.json) passed seven groups covering all 27 requirements, migration/recognition, the new showcase/filters, exact record preservation, keyboard details/focus, both themes, 320–1440px layouts, text to 400%, contrast/forced colours, a real unlock, Journal and production offline reopening. The wrapping issue found at 400% was corrected before final acceptance. No runtime exceptions.

Two final captures: [desktop](evidence/cabinet-polish-20261216/cabinet-desktop.png) and [phone](evidence/cabinet-polish-20261216/cabinet-phone.png). Test records stay in an isolated browser profile. [All eight permanent Solitaire groups](evidence/cabinet-polish-20261216/solitaire/results.json) passed without new captures. Production SEO verification passed all 60 documents, including concurrent editorial additions; this milestone does not author or publish those additions.

Local candidate only. Existing owner/device/release acceptance gates remain; no Git commit, push or hosted publication.
