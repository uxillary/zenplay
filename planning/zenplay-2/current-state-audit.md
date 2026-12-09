# Current-state audit

9 December 2026 · ZP01 · repository `main` at `223ed529ef59fca3e34fa39d3c0100860cf4e015`.

## Verdict

ZenPlay has a substantial foundation worth preserving. Its shortfall is the quality and coherence of the experience built on that foundation. The games run, recover saves, offer accessible controls and work offline. They do not yet share a convincing art direction, comfortable board geometry or a satisfying rhythm of discovery, play and completion.

The next programme should improve the existing eight games before increasing the catalogue or commercial scope. Solitaire is the flagship; mobile Sudoku and Mahjong contain more urgent comfort defects. A successful build is a necessary technical check, not evidence of a beautiful or enjoyable product.

## How this audit establishes truth

| Evidence class | Meaning | Limits |
| --- | --- | --- |
| Source inspected | Present in this checkout, including current code and historical decisions | Does not establish deployment or owner acceptance |
| Local browser observed | Fresh production build in real Edge 158.0.4370.61, disposable profile | CSS viewport/touch emulation, not physical Android/iOS |
| Public production observed | Read-only browser visits to all eight live game URLs and homepage on 9 December | No authenticated dashboards, deployment SHA or account lifecycle verification |
| Previously reported | README or dated milestone records of owner/provider checks | Historical evidence, not repeated in ZP01 |
| Proposed | Design studies and ZP02–ZP12 scope | No implementation approval |

The initial shell was clean on `main`. Recent history includes the M20 SEO catalogue, the M21 game-first workspace (`a904d56`), game icon source sheets, per-game identities (`28aebaa`), and merge `223ed52`. No branch was switched or created. Existing work and its decision history remain intact.

## Repository inventory and status

| Area | Actual state | Preserve / next concern |
| --- | --- | --- |
| Runtime | React 19, TypeScript, Vite 7, Tailwind 4; eight lazy game screens | Keep static deployment and pure engine boundaries |
| Games | Solitaire, Sudoku, Pairs, Word Search, Noughts & Crosses, Fifteen Puzzle, Mahjong Solitaire, Flags Quiz | All source-available and live routes observed; visual acceptance remains separate |
| Shared experience | `GameShell`, `GameToolbar`, `GameDialog`, accessibility provider, Help disclosure, display preferences | Reuse behaviour; improve visual tokens, modality and board-specific layout |
| Saves | IndexedDB `zenplay-local`, version 1, `gameSaves` and `statistics`; versioned settings in `zenplay-settings`; local profile | Keep IDs, records and migration readers; do not reset storage during redesign |
| Offline | Workbox precache, lazy game bundles, known-route offline handling, explicit update prompt | Preserve all-game offline play and no active-game forced refresh |
| Accounts | Optional Supabase email OTP and explicitly connected private profile | Display name and favourite game only; no current save/stat/settings sync |
| Monetisation | Fictional Support prototype; SQL ledger and checkout/webhook scaffolds | No wired purchase UI, active entitlements or payment-derived progression established |
| Artwork | Eight generated icon masters/source sheets; 12 CC0 court SVGs; shared numbered-card suit/pip vectors; card backs; 195 flag SVG mappings; game-specific tile/icon art | Preserve provenance and IDs; resolve small-size legibility and visual mismatch |
| SEO | Build-time renderer, canonical routes, metadata, nine-URL sitemap, noindex utilities, exact aliases/404, closed Help for rules | Keep gameplay uncluttered; current public indexing is blocked |
| Hosting | Static `dist/` intended for Cloudflare Pages; Supabase optional backend | No new hosting, runtime SSR, analytics or database needed for the visual programme |
| Distribution | Root and per-game manifests/icons, install guidance, prompt handling | Physical installs and shared-origin identity/save continuity still need acceptance |
| Sound / daily / progression | No shared sound system or implemented cross-game daily/progression experience found | Existing per-game statistics are useful foundations, not a reward system |

Key source locations: [catalogue](../../src/app/gameCatalogue.ts), [application](../../src/app/App.tsx), [shared shell](../../src/components/GameShell.tsx), [settings](../../src/lib/settings.ts), [database](../../src/persistence/database.ts), [PWA/build](../../vite.config.ts), [public rendering](../../src/seo/PublicShell.tsx), [infrastructure](../../infrastructure/README.md).

## Production has advanced beyond the old preflight

The November M20C preflight described older production at `abd855d` and a newer candidate preview. That is historical. Fresh public inspection now finds all eight named SEO game documents, the compact game-first workspace, homepage game icons and per-game manifest links. These features have reached the served product. Exact deployed commit identity is unverified: the served CSS filename matches the local build, but JavaScript bundle hashes differ, which can reflect build environment, public configuration or source differences. Bundle names are not proof of a commit.

Public responses presently show:

- Homepage and all eight game pages: `data-indexing=noindex` and `noindex,follow` meta. Observed HTML responses also carry `X-Robots-Tag: noindex, follow`.
- `/robots.txt`: HTTP 200, `User-agent: *` and `Disallow: /`.
- `/sitemap.xml`: HTTP 200 and nine canonical URLs, while the response is also noindex.
- All nine browser pages load `https://static.cloudflareinsights.com/beacon.min.js`. Repository-only claims that no analytics is configured do not describe the served product completely. The script's presence is established; data handling and current dashboard settings were not audited.
- No runtime exceptions in the read-only live page observation. This does not certify hosted offline updates or authentication.

See [live evidence](evidence/production.json) and [live screenshot](evidence/live-solitaire-390.png). The failed sandbox network attempts in `audit.json` are environment failures; they are **not evidence of a public outage**. No Cloudflare settings were changed. The current noindex policy is an SEO release blocker pending the owner's intended indexing decision and an authorized rebuild/release.

## Reconcile the context documents

| Document | How to use it now |
| --- | --- |
| `context.md` | Historical MVP only; its one-game/no-account scope is superseded |
| `context/ZENPLAY_PROJECT_CONTEXT.md` | Product trust/accessibility direction; older bans on daily rewards need interpreting against this new request for optional daily play and progress |
| `context/GROWTH_SEO_MONETISATION_ROADMAP.md` | M20–M24 history; not the new execution plan; its exploratory prices do not override M17A.2 |
| M19 series | Completed Solitaire artwork, mobile layout, gesture and acceptance work; retain fixes and assets, not just the latest screenshot |
| M20C release preflight | Important release gates and historical authenticated hosting evidence; deployed content has since advanced |
| M21B.1 | Shared workspace implemented and now publicly observable; game-specific/physical-device and owner acceptance still unresolved |
| M21A game identities | Implemented and publicly observable; installation is browser-dependent and device acceptance remains open |
| M17A.2 / M17C | Stripe and £2/£5/£10 are recorded owner decisions, not new exploratory prices; Aura/public profiles/leaderboards remain future proposals |
| Infrastructure inventory | Useful boundaries, but its hosting/analytics unknowns are partly superseded by the dated M20C evidence and this live observation |

The new roadmap preserves old records and explicitly reopens conflicts at owner gates. It does not silently repeal approved commercial choices or implement old public-profile ambitions.

## Experience findings across the product

| Dimension | Finding | Programme response |
| --- | --- | --- |
| Identity and visual quality | A wordmark, dark panels, bordered buttons and mismatched per-game materials; generated app icons promise richer games than the boards consistently deliver | Choose one art direction, connect discovery artwork to actual gameplay |
| Screen utilisation | Desktop Solitaire is capped at a 900px-wide, 536px-high table in a 1440 × 1000 viewport; Mahjong stretches huge on desktop and shrinks to tiny targets on phones | Intentional game-specific size limits, readable play areas and reachable actions |
| Typography | Reliable system stack and readable labels, but little hierarchy beyond large bold headings; numerous form-like buttons | Separate display, control and game typography; use fonts locally, preserve zoom |
| Touch | Tap-first exists and several flows work; real cards/cells need geometry review, not just responsive containers | Test actual target bounds, occlusion, drag thresholds, scroll/gesture conflicts |
| Settings | Global display, Solitaire appearance and Game Options are separate destinations; 390px settings page is roughly 2487px tall | One coherent settings model with concise in-game controls and optional expanded preferences |
| First visit | Games are available without registration; homepage is about 2179px tall at 390px; top utility actions precede game choice | Lead with a playable/resumable game; introduce help in context, avoid a compulsory tour |
| Feedback | Functional text status and conventional dialogs; little common tactile language or completion identity | Shared select, move, mismatch, solve and finish states with reduced-motion alternatives |
| Accessibility | Strong existing modes, semantic boards, spoken labels, keyboard paths and focus handling | Keep them; close mobile geometry gaps, audit contrast/forced colours and dialog background isolation |
| Replay and reward | Random/replayable engines and local statistics, but thin authored puzzle stock and no shared reason to explore/return | Curated variety, useful hints, optional keepsakes and an accessible daily archive |
| Installation | Detailed root/per-game guidance exists, but installation language and browser differences create complexity | Offer a discreet save/bookmark/install entry after useful play; state local-save continuity accurately |
| SEO separation | Rules are already inside closed native Help; active play no longer carries a long article tail | Preserve it. Publish future teaching articles separately and link them from Help |
| Ethical commerce | Static support page openly fictional, but paid Aura is an ambitious future identity system | Keep gameplay reward independent of spend; reduce initial commercial scope before enabling payments |

## Performance and verification

Fresh `npm run build` passed. Workbox reported **325 entries, 6944.22 KiB (about 6.78 MiB)**; this is the precache report, not compressed initial transfer or a field performance score. The browser entry and application chunks were about 70.25KB and 76.62KB gzip respectively; lazy game chunks ranged about 1.83–13.45KB gzip. Account code remains an opportunity for later loading review, not a reason to add infrastructure. Large 512px game icons are deliberately excluded from precache. Existing Browserslist age and Node module-registration warnings are recorded; dependencies were not upgraded.

Fresh `npm run test:seo-browser` passed for all thirteen shells, all eight games, saves/Continue/history, emulated dragging, Help/preferences, 320/390/768/1440 reflow, offline navigation and explicit worker updates, with zero runtime/console warnings. **Sudoku still visibly clips in the separate experience captures.** The existing width assertion cannot see content hidden by clipping. No new implementation-mirroring unit tests were added for this planning change.

No trustworthy field Core Web Vitals, retention rates, touch success rates, user interviews or satisfaction scores are available. Do not invent a baseline. Later acceptance should include low-end physical devices, network/CPU-constrained cold starts, Safari/Firefox, VoiceOver/TalkBack/NVDA, 200%/400% zoom and a stable-origin two-release PWA update test with different assets. Existing synthetic worker tests cannot replace that last check.

## Priority and boundary

P0: record the live indexing/privacy decision and preserve offline/data/accessibility contracts. P1: comfortable mobile Sudoku/Mahjong, flagship Solitaire, coherent shared experience and discovery. P2: content variety, daily play, keepsakes, sound. P3: optional synchronisation, cosmetics and wider distribution after the core experience earns owner acceptance.

No production fixes are included in ZP01, including fixes that appear small. The only next step is owner review of the direction, programme and explicit decisions.
