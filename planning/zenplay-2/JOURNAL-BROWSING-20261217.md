# Journal browsing refinement — 17 December 2026

Owner requested another improvement pass after reviewing the illustrated journal.

- Illustrated game bookmarks browse actual retained entries. Choosing a game shows its opened sessions and results, clears the previous date/kind selection, and narrows available date tabs to that game. Counts are journal entries, never inferred wins or sessions.
- A live result count names the selected game. Reset view restores Accomplishments, all games and dates, brings the All games bookmark back into sight, and returns keyboard focus to the journal heading.
- Per-game records now lead with games that have tracked or older undated play. Unused games remain available inside Other games. Record disclosures offer actual Play links and View entries when dated entries exist; View entries focuses the journal heading and reveals the chosen bookmark.
- The empty personal-best display now links its illustrated Fifteen/Pairs/Flags examples to the corresponding games. No best or progression is invented.

All changes are presentation and in-page browsing state in `PlayingJournal.tsx` and its scoped stylesheet. Existing outcomes, units, UTC dates, receipts, comparisons, ownership, settings and saves are unchanged. Dated and undated totals remain distinct. Filters do not persist or write records. The default journal still opens on Accomplishments.

## Verification

Build, relevant ESLint and seven existing collection/presentation unit cases passed. The [existing personal-records browser suite](evidence/journal-browsing-20261217/checks.json) passed eight groups, including new real-game filtering, scoped dates, keyboard bookmarks, reset visibility/focus, quieter unused-game records and shortcut focus. Full-record comparisons prove browsing leaves records intact. Existing outcome/recognition, modal, responsive/400% text, independent-save, real-unlock and production offline checks remain passing. No runtime exceptions.

Two captures were inspected: [desktop](evidence/journal-browsing-20261217/journal-desktop.png) and [dark phone](evidence/journal-browsing-20261217/journal-phone.png). The reset assertion checks that the selected shortcut is visible rather than assuming a zero scroll offset, allowing native scroll snapping. Test data stays in a disposable browser profile.

[All eight permanent Solitaire groups](evidence/journal-browsing-20261217/solitaire/results.json) passed without extra captures. Production SEO/static verification passed 61 documents and final precache revisions, including concurrent editorial work not authored by this milestone.

Local candidate only. No Git commit, push or publication. Existing owner/device/release gates remain open.
