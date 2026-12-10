# ZP07B — The Daily Table

**Acceptance update — 10 December 2026:** The ZP07C brief explicitly confirms ZP07B owner approval and commit. Its original pending-acceptance handoff below is historical. ZP07A's separate acceptance remains unconfirmed. The current review gate is [ZP07C](ZP07C.md).

10 December 2026 · Europe/London. Implemented in the existing checkout/branch. **Stop for owner visual and functional acceptance. ZP07A acceptance remains pending explicit owner confirmation. No commit, push, merge, deploy or publication.**

## Preview and experience

After `npm run build`, run `npm run preview -- --host 127.0.0.1 --port 4176 --strictPort`. [Games room](http://127.0.0.1:4176/) · [Daily Table](http://127.0.0.1:4176/daily/).

Home retains ordinary Continue, favourites/recent games and all eight games, with a compact Daily Table entry showing genuine progress. The dedicated editorial table has three illustrated puzzles, difficulty, saved/completed states, a dated archive, unlimited replays and a completed-table finish. Challenge play reuses the accepted game screens, Help, accessibility controls and completion dialogs. Its dated banner and return links distinguish it from free play. Replay retains the same configuration; it never changes to an easier puzzle under the same identity.

## Generation and date policy

- **UTC dates**, archive beginning **10 December 2026**. One edition worldwide; travel/DST does not change a date's content. No earlier or future puzzles are exposed. All supported past days remain playable; no streaks, expiry or missed-day penalties.
- Frozen catalogue **V1** rotates three distinct games from four, using integer date/slot arithmetic. Each identity includes date, game, seed, configuration, content reference, completion rule and generator version. A golden fingerprint guards the original eight-day catalogue against accidental changes.
- The table rolls over at UTC midnight or on returning to the page. An active attempt keeps its explicit original date and identity; midnight never replaces its board. Device clocks are local, user-controlled entertainment data.

| Game | V1 policy |
| --- | --- |
| Sudoku | Deterministic selection from six existing, validated, uniquely solvable puzzles. Existing easy/medium/hard grades are retained. |
| Word Search | Deterministic selection from twelve existing seeded, validated six-word puzzles, with theme variation. |
| Pairs | Seeded shuffle of 6, 8 or 12 pairs, with a pinned card order and board size. |
| Fifteen | Seeded legal 20/40-step shuffles; solvability is preserved by legal moves and checked by the existing validator. Shuffle steps describe configuration, not an optimal solution length. |

Sudoku/Word Search are a finite curated collection and can repeat on different dates; no promise of endlessly unique puzzles. Solitaire/Mahjong are excluded from this initial catalogue. No unverified solvable-deal claims. No API, account or daily server job.

Future generator/content changes must use a new version and retain V1 reproduction for its archive. Unknown URL versions are unavailable rather than silently substituted. Ordinary game URLs and public search metadata stay separate: `/daily/` and all its query variants are a private **noindex** utility with the root PWA identity.

## Persistence and progression

Database **V2 → V3** adds only `challengeSaves`. Each schema-1 challenge save uses its full challenge ID as key and retains its definition, session identity and state. Ordinary save/statistics stores are unchanged. Reads wait for queued snapshots across navigation. Save/version/configuration mismatches block restoration and preserve the record; an explicit challenge-only reset is offered. Settings can clear daily attempts separately. Clearing ordinary saves leaves daily attempts; progression reset has its existing independent semantics.

Progression **schema V1 → V2** adds completed-table receipts, preserving existing achievements, timestamps, entitlements, receipts and history. No historical tables are fabricated. First qualifying challenge completion and the third distinct challenge commit through ZP07A's transactional event boundary. Repeated callbacks and reloads are idempotent; replay attempts are counted separately but cannot add another challenge/table/puzzle accomplishment. Daily replays do not overwrite ordinary personal bests or game statistics.

Three cumulative achievements: first daily challenge, first complete table and ten completed tables on any dates. **No new cosmetic rewards**; ZP07A's existing descriptors remain intact. Cosmetic collection work is deferred to ZP07D.

## Verification and remaining gates

Passed: **268 unit tests (10 new), lint, TypeScript/SSR/client/PWA build, SEO and game identities, all-eight-game/offline/PWA regression and six focused Daily Table browser checks**. Additional focused accessibility checks cover 125/200/400% text at 320px, contrast/forced colours, reduced motion, touch and keyboard focus. [Final checks and logs](evidence/zp07b/verification.json) · [daily browser results](evidence/zp07b/checks.json) · [accessibility results](evidence/zp07b/accessibility.json). Reproduce with `npm run test:daily` and `node scripts/verify-daily-accessibility.mjs` after building.

The automated browser uses a disposable profile and a simulated 14–15 December clock to exercise archive/midnight behaviour; screenshots show test activity, not owner history. Exactly three captures: [desktop with keyboard heading focus](evidence/zp07b/daily-table-desktop.png), [dark phone, partial](evidence/zp07b/daily-table-phone-partial.png), [completed table](evidence/zp07b/daily-table-complete.png).

Owner review: open today's table, play/resume a challenge, return to the dated table, complete it and replay. Review archive selection, phone layout and the separate reset confirmation. Stop at ZP07B; no cabinet, cosmetics or audio implementation.

**All outstanding gates retained:** physical iOS/Android/tablet, touch/native zoom, screen readers and older-player comfort; artwork provenance and outstanding owner-browser polish; remaining G3/G4 acceptance; production indexing and hosted analytics/privacy decisions; native installation and stable-origin two-release PWA update/save continuity; account/payment release boundaries. Automated browser emulation does not close these gates.
