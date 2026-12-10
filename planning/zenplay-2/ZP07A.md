# ZP07A — Player progression foundations

**ZP07B continuation note — 10 December 2026:** The subsequent brief authorises [Daily Table implementation](ZP07B.md) but does not confirm ZP07A owner acceptance. Acceptance remains pending. The delivery below records the original foundation contract; B adds progression schema V2/table receipts and database V3/challenge saves.

10 December 2026 · Europe/London. Continues in the supplied checkout and branch. **ZP06 owner visual acceptance is recorded from the ZP07A brief. Stop after ZP07A for owner acceptance. No commit, push, merge, deployment or publication.**

## Delivered boundary

`src/progression/` owns typed gameplay events, pure evaluation, declarative achievement/reward catalogues and persistence orchestration. Screens report authoritative engine results using their existing session IDs. Completed-save recovery in Solitaire/Sudoku/Pairs also uses the same boundary before deleting terminal saves. No engine/rule or schema-1 save format changes; existing statistics remain separately authoritative for the games-room records.

| Game | Supported event information |
| --- | --- |
| Solitaire | New hand; genuine win and recorded history length. No loss inferred from abandoning a hand or no useful move. No new move best across mutable draw modes. |
| Mahjong | New Turtle; cleared board, removed-pair move count. Blocked boards are not invented losses. |
| Sudoku | New puzzle ID/difficulty; solved puzzle ID/difficulty. Undo history is not claimed as elapsed time, attempts or an unassisted score. |
| Word Search | New puzzle ID; solved puzzle ID/theme and words found. Words found are not moves. |
| Pairs | New board size; all pairs found, board size and turns. Best turns remain separate by board size. |
| Fifteen | New puzzle; solved arrangement and actual move count. Comparable completed move bests can improve. |
| Noughts & Crosses | New round; mode, applicable computer difficulty, winner and actual placements. Computer win/loss, draw and two-player winner remain distinct. |
| Flags | Start only after setup; mode/region. Classic/Reverse correct answers and questions stay separate from Practice learned flags/additional attempts. A finished quiz is not called a win or loss. |

Completion is one event with an explicit outcome; consumers can distinguish completion, wins, losses and draws without granting two credits. Compatible personal-best improvements and qualifying challenge completion produce derived history events in the same transaction. First results establish a best; ties are not improvements. No aggregate history is imported: new starts count only from this version, while a reliably validated existing save may finish and contribute once.

## Storage, integrity and recovery

- The existing `zenplay-local` IndexedDB advances **database V1 → V2**, adding only `progression`. Existing `gameSaves` and `statistics` object stores and data are preserved. The progression record itself is **schema V1** at key `local`.
- One read/write transaction updates session receipts, game/outcome aggregates, comparable bests, incremental achievements, unlock timestamps, reward entitlements, challenge results and recent history. Concurrent tabs serialize through IndexedDB. Toasts are emitted only after commit; duplicates emit no unlock notification.
- Receipts use the full game/session identity and separate start/completion phases. They are retained for all observed sessions, including after the latest 100 history events are evicted. Reloads, repeated callbacks, restored saves, remounts and old A/new B/old A replays cannot earn another progression credit.
- Ordinary writes validate the entire supported record, fail closed on malformed/future schemas and do not overwrite the original. This first version needs no record migration. Future versions require an explicit tested migration in `model.ts`; a database upgrade must continue to preserve old stores. Explicit Reset progression may recover damaged/unsupported data and is destructive only to the progression record.
- IndexedDB is local and requires no network/authentication. If storage fails, no unlock is reported as committed and a dismissible notice explains the failure; gameplay continues. Resumable games retain a terminal snapshot when progression completion cannot be saved, allowing a later restoration to retry. Session-only Flags/Noughts rounds cannot be recovered after closing the document if storage is unavailable. Starting a new game can replace an unsaved terminal snapshot.
- No unbounded gameplay log: recent history is capped at 100 events. Small receipt identities remain unbounded to preserve deduplication. Quota failure is handled honestly, with no silent receipt eviction.
- Appearance/preferences, save clearing, statistics clearing and progression reset are independent. **Settings → Your data → Reset progression** explains that awards, history, challenge results and earned keepsakes reset while session receipts remain to prevent replay credit. Clearing browser site data deletes all local data, including receipts; separate installations/origins may have separate stores. Resetting a valid record retains its local player identity and increases its revision.
- `playerId`, revision, event/session identities, timestamps and immutable challenge definitions provide a future optional-sync boundary. No upload, backend, merge algorithm, account association or trusted ledger is implemented. This is personal entertainment data; local clocks and local storage are user-controlled.

## Representative achievements and feedback

Five declarative achievements: first finished game/round; three different games tried; one solved Sudoku; three solved Fifteen puzzles; one finished Flags practice session. Progress is incremental, unlocks occur once and timestamps are permanent until explicit reset. Catalogue entries support artwork references and reward associations. First finish grants a small keepsake descriptor; its collection display is future scope. **Classic and Heritage remain existing free artwork**, independent of entitlements and game saves. No paid rewards, purchasing or currency.

Feedback uses the accepted paper/ink/gold tokens, a polite live region and a labelled 44px dismiss button. It never takes focus, waits until modal dialogs close, pauses while hovered/focused or the page is hidden, and otherwise lasts eight seconds per unlock. It has no motion, sound or blocking overlay. Notifications are in-memory feedback for this document and are not replayed on reload; persisted unlocks remain authoritative. No cabinet/journal redesign, streak, deadline, scarcity or attendance penalty.

## ZP07B preparation

`ChallengeDefinition` includes a stable full identity, UTC calendar date, game, 32-bit seed, difficulty, content ID, generator version and explicit finish versus solve/win completion rule. UTC is the proposed common date policy, unaffected by travel/DST; no timer or compulsory daily participation. Identical challenge attempts retain the first completion and increment unique completed attempts. Duplicate sessions do not. Definitions and referenced content can be bundled/cached for offline use. No daily content or Daily Table UI is shipped in A.

| Existing engine | Deterministic support and remaining work |
| --- | --- |
| Sudoku | Stable IDs for six bundled validated puzzles; selection is deterministic, not an unlimited seeded generator. ZP07B needs a reviewed content schedule. |
| Word Search | Bundled puzzles already generated with a seeded RNG and stable IDs; content/version selection still needs a challenge adapter. |
| Pairs, Fifteen, Mahjong, Flags | Accept injected random sources. Reproducibility with the foundation RNG is tested. Future adapters must pin generation options and content/data versions. Fifteen uses solvable legal shuffles; Mahjong builds reverse-removal Turtle deals. |
| Noughts | Fixed initial board; computer move selection accepts an injected random source. No daily scenario or meaningful challenge specification exists yet. |
| Solitaire | Direct `Math.random` shuffle; no seeded adapter in the current engine. ZP07B must add/version deterministic dealing and separately verify any solvability claim. This delivery makes no guaranteed-solvable claim. |

No challenge adapter is attached to ordinary saves in A. B must bind immutable challenge identity/generation version to attempts without overwriting ordinary unfinished games. Optional archive, availability copy, repeat-attempt UI and content validation remain B acceptance work. See the [ZP07A–E roadmap](roadmap.md).

## Verification and owner review

Passed: **258 unit tests (15 new), ESLint, TypeScript/SSR/client/PWA build, SEO and eight-game identity checks, existing all-game/offline/PWA browser regression, and eight focused progression browser checks**. Focused checks include genuine completions across all eight games, database V1 upgrade, offline A/B/A replay, terminal-save retry, actual Heritage selection, failed transactions and independent reset/cancellation. Focused model command: `node --test --experimental-strip-types src/progression/progression.test.ts`; production browser: `npm run test:progression`. [Browser results](evidence/zp07a/checks.json), [final verification/logs](evidence/zp07a/verification.json). Only two screenshots: [desktop feedback](evidence/zp07a/achievement-desktop.png), [dark phone feedback](evidence/zp07a/achievement-phone.png). Test data exists only in disposable browser profiles.

Owner review: complete a game/round, close its completion dialog and review the achievement message; try three games; inspect Settings' separate reset confirmation. No fixed puzzle schedule is exposed. Native preview after build: `npm run preview -- --host 127.0.0.1 --port 4173 --strictPort` → [local homepage](http://127.0.0.1:4173/).

**Retained gates:** physical iOS/Android/tablet/touch and native zoom, screen readers/older-player comfort, artwork provenance and remaining owner-browser polish, G3/G4 final acceptance where outstanding, production indexing configuration and hosted analytics/privacy decision, native installation and stable-origin two-release installed-PWA update/save continuity, and account/payment release boundaries. Browser emulation does not close these gates. No deployment, publication or merge.
