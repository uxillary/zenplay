# ZenPlay 2.0 — prioritised ZP01–ZP12 programme

**ZP01 delivered; ZP02 implemented locally, awaiting owner visual acceptance (9 December 2026).** The owner selected Classic Premium and authorised the homepage/shared-foundation transformation, bringing that work forward from ZP03/ZP06. ZP03 onward remains proposed except for the specific progress recorded below. No deployment, publication or merge is authorised. See [ZP02 delivery and indexing findings](ZP02.md).

## Dependency and priority map

`ZP01 → ZP02 → ZP03 → ZP04 → ZP05 → ZP06 → ZP07 → ZP08 → ZP09 → ZP10 → ZP11 → ZP12`

The arrows show the default acceptance order, not a requirement to block harmless research. ZP06 discovery design can develop alongside ZP04/05 once ZP03 is accepted. ZP07 content curation can begin after ZP02 but integration waits for the flagship and local-data contract. ZP08 sound production follows the approved art direction. ZP09 sync and ZP11 monetisation are optional and may be deferred beyond the first renaissance release. ZP10's **live noindex/privacy decision is a P0 owner issue now**, even though broader localisation follows later; any actual hosted fix still requires separate authorisation.

## ZP01 — Product renaissance and experience audit

**Priority:** P0 planning. **Dependencies:** existing repository and public site. **Output:** current-state and game assessment, five-size browser evidence, competitive research, three seven-view visual directions, principles/assets/programme/decisions and browsable review.

**Acceptance:** all eight games inspected in a real browser, desktop/320/360/390/tablet captures, production versus source distinguished, limitations stated, prior work preserved. **Gate G1:** owner reviews direction, priorities and conflicts. Stop here. Physical-device and user-study acceptance remains future work rather than a fabricated ZP01 result.

## ZP02 — Visual identity and homepage transformation

**Status:** Implemented locally; **G2 owner visual acceptance pending**. Approved scope supersedes the earlier artwork-only proposal. Classic Premium is the primary brand; Modern Calm informs uncluttered interaction and accessibility; Modern Calm/Cosy Arcade prototypes remain preserved for future themes.

**Delivered:** semantic brand colour/type tokens, serif editorial homepage, eight illustrated game tiles adapted from ZP01, actual instant-play/Continue links, refined homepage navigation, light/dark/high-contrast treatments, text-size/reduced-motion/Simple Mode support, subtle feedback and responsive composition. New visitors default to warm light; stored preferences retain precedence. Game engines, save schemas, offline policy, individual application identities, accounts and payments are preserved. Daily Table/progression are omitted.

**Verified:** 235 regression tests, lint, production build, SEO/build checks, targeted homepage browser checks and the existing all-game browser suite. Responsive widths 320/360/390/768/1024/1440; enlarged-text reflow; keyboard skip/focus/Back; touch launching; six real saved-game continuations; offline catalogue/game reloads and worker update safety. Six final representative captures in `evidence/zp02/`.

**Remaining:** owner visual acceptance; physical-device/screen-reader review remains a later release gate. Full gameplay art/deck/completion packs and all-game redesign remain future work. Public indexing is still restricted: exact source policy and previously authenticated missing Production branch flag documented in ZP02; current public noindex/disallow reconfirmed. Fresh provider-settings read returned HTTP 403. Correction needs separate hosted approval and rebuild. **Stop after ZP02.**

## ZP03 — Shared experience design system

**ZP02 progress:** brand tokens, display typography, homepage interaction states and appearance integration are implemented. Shared modal/toolbar/settings consolidation and all-board acceptance remain future work; this milestone is not complete.

**Priority:** P1. **Depends:** ZP02 representative approval. Implement semantic tokens, type/spacing/target rules, game frame, action controls, Help, settings, save/offline notices, completion and modal patterns. Consolidate appearance versus display preferences without changing their storage semantics.

**Reuse:** existing `GameShell`, `GameToolbar`, `GameDialog`, accessibility provider and settings readers. **Acceptance:** keyboard/focus/background isolation, high contrast, reduced motion, handedness, Simple Mode, 200%/400% reflow; all eight shell previews; no document-clipping workaround hiding content. Existing save/settings fixtures survive. **Gate G3:** owner accepts shell and two representative boards before catalogue rollout.

## ZP04 — Flagship Solitaire overhaul

**Priority:** P1 flagship. **Depends:** ZP03 and card art. Refine phone/desktop table composition, rank/corner legibility, reachable frequent actions, selection/destinations, drag/tap cancellation, dealing and restrained completion. Clarify random versus future validated solvable play. Keep appearance changes safe during a hand.

**Reuse:** existing engine, persistence, drag gesture logic, Undo, safe auto-finish, pip vectors and courts. **Acceptance:** opening/middle/long-stack/win/no-useful-move states across all requested widths; tap, mouse, keyboard and physical touch; left/right handed; offline/resume/update continuity; no obscured piles or accidental page gestures. **Gate G4:** owner and representative players accept the flagship's feel, not only screenshot polish.

## ZP05 — Remaining seven games

**Priority:** P1 Sudoku/Mahjong comfort, then P2 others. **Depends:** ZP03, ZP04 shared interaction lessons, relevant ZP02 assets. First fix Sudoku edge clipping and entry placement; prototype a usable mobile Mahjong view before scaling artwork. Then improve Pairs board proportions, Word Search target placement, Fifteen feedback, Noughts rematch and Flags setup/learning flow.

**Reuse:** existing engines, puzzle/save IDs, tile/flag data and accessibility semantics. **Acceptance:** per-game criteria in the assessment; all difficulties/board sizes/modes and mid-game states; responsive target/occlusion checks; at least one real completion per game plus persistence regressions. Curated Sudoku has unique solutions and technique-based grades. No silently replaced saved Mahjong layout. **Gate G5:** owner signs off each game; unresolved comfort defects block its release claim.

## ZP06 — Homepage and discovery

**ZP02 progress:** the Classic Premium homepage, compact eight-game catalogue, honest Continue, native launch links and offline guidance are implemented and browser-verified. Owner/player discovery acceptance and any subsequent refinements remain open; no analytics or favourites system was added.

**Priority:** P1. **Depends:** ZP03 and honest artwork from ZP04/05. Lead with play, exact Continue and a compact visual catalogue. Explain the ad-free promise without administrative clutter. Add contextual favourites only if useful; installation/bookmark guidance follows demonstrated value. No forced onboarding.

**Reuse:** catalogue, route identities, Continue readers, install helper and native links. **Acceptance:** participants find/start/resume a game without assistance; eight games remain discoverable on narrow phones; no keyboard-only traps or fake resume; browser Back/deep links work; catalogue art matches actual play. **Gate G6:** first-visit and returning-player review. No engagement analytics added by implication.

## ZP07 — Daily challenges and progression

**Priority:** P2. **Depends:** accepted games, curated content, ZP03 completion patterns and local schema design. Start with one optional validated Solitaire deal and one Sudoku puzzle per date, available offline after content is cached. Add private, hideable achievements/keepsakes from understandable gameplay accomplishments.

**Reusable outputs:** versioned challenge catalogue, stable content IDs, completion events, idempotent local reward ledger, shared archive and achievement views. A static authored catalogue needs no daily server job. Define local-date/timezone/travel behaviour; never overwrite an unfinished ordinary game. **Acceptance:** known solutions and quality review, replayable past dates, offline date/content availability explained, clock changes cannot duplicate rewards, no streak penalties or expiring rewards. Avoid retroactive claims from unavailable history. **Gate G7:** owner approves reward rules, archive scope and no-pressure copy. Paid Aura remains separate.

## ZP08 — Sound and atmosphere

**Priority:** P2. **Depends:** approved direction, motion/state vocabulary and content budgets. Introduce a small consistent sound set and subtle animation; ambience is optional and independently controlled.

**Reuse:** shared settings and event boundaries. **Acceptance:** no autoplay, mute/volume/remembered preference, browser audio unlock after gesture, suspension in background, no stacked noise, no sound-only feedback; reduced motion equivalent; low-end performance and download budgets met. **Gate G8:** listening/device comfort review, including people who prefer silence. Silent play stays complete.

## ZP09 — Profiles and synchronisation

**Priority:** P3 optional. **Depends:** stable local schemas and ZP07 event ownership. First clarify local profile versus account. If approved, expand existing private Supabase profile to opt-in cross-device continuity with explicit upload scope, conflict handling, offline queue, export and deletion semantics.

**Reuse:** current OTP, private-profile/RLS and account deletion. **Acceptance:** offline play never waits for auth; sign-out/deletion retain local games by default; two-device conflicts and partial failures do not erase progress; user can inspect what syncs. Public profiles, social discovery and leaderboards are excluded from this release proposal unless separately reopened. **Gate G9:** owner accepts privacy, schema and migration plan before backend expansion. Defer sync if value does not justify complexity.

## ZP10 — Internationalisation and SEO

**Priority:** P0 live release decisions; P2 localisation. **Depends:** stable copy/routes and G1 indexing/privacy direction. Preserve canonical Play URLs and Help separation. Review production noindex build policy/beacon with explicit approval; later extract UI strings, format dates/numbers, choose first languages and publish original editorial guides separately.

**Reuse:** prerender architecture, metadata/discovery tests and typed game catalogue; no runtime SSR. **Acceptance:** intended public pages indexable after an authorised production rebuild; previews/utilities stay noindex; headers/robots/aliases/404 checked live; no beacon contradicts the accepted privacy promise; long translations/RTL feasibility and word-puzzle content reviewed; offline language fallback. **Gate G10:** language scope and actual release configuration accepted. New language URLs require deliberate canonical/hreflang policy.

## ZP11 — Ethical monetisation

**Priority:** P3 optional, after excellent free play. **Depends:** owner commercial reconfirmation, ZP02 assets, appropriate optional account/entitlement design and review of existing server ledger. Respect recorded Stripe/£2/£5/£10 decisions unless explicitly superseded. Recommend one transparent permanent cosmetic offer or voluntary support as the first limited release; reconsider complex paid Aura before investing.

**Reuse:** existing ledger/webhook/checkout scaffolds after verification; never trust client success redirects. **Acceptance:** previews and exact benefits/prices, signed webhook idempotency, restore, full/partial refund and dispute handling, honest offline entitlement behaviour, account-deletion/financial-retention policy, provider/tax/consumer wording reviewed. Free core games, accessibility, saves, hints and Undo remain complete. No recurring billing by default. **Gate G11:** separate approval for configuration, test transactions and then live commerce. Existing scaffolds do not establish payment readiness.

## ZP12 — Release and distribution

**Priority:** P1 release quality. **Depends:** accepted intended scope from ZP02–ZP10; ZP09/11 only if included. Prepare a staged release candidate, physical-device matrix, save migration/rollback evidence, install/bookmark flows, app identity and offline/update review. PWA first; Android/Steam/store wrapping only after a separate feasibility and maintenance decision.

**Reuse:** Cloudflare static Pages, current PWA and Supabase where justified. **Acceptance:** no known critical gameplay/data/accessibility defects; real Android/iOS/tablet/desktop sessions; stable-origin two-release update with different assets; existing user saves preserved after update; correct canonical/indexing/privacy responses; no active-game forced refresh; support and rollback plan. Existing Git-connected hosting may deploy documentation pushes: verify triggers before any push. **Gate G12:** explicit release approval. Do not deploy, publish, merge or enable payments merely because checks pass.

## Programme guardrails

Every implementation milestone should name its changed surfaces, preserve baseline fixtures, exercise affected real interactions and record owner decisions. Prefer automated viewport checks; ZP02 limits evidence to six representative captures. Full suites run when relevant to changed behaviour, not as a substitute for experience review. First release can omit sync, commerce and store wrappers; it cannot omit comfortable play, accessibility, offline continuity or trust.
