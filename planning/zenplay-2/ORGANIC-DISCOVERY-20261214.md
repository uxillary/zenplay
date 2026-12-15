# Organic discovery and installation paths — 14 December 2026

Implemented locally: six useful search-entry pages inside the existing Discover library. The homepage, shared navigation, game boards, Solitaire contract and CSS are outside this change. Existing uncommitted home/navigation work was present at the start and is preserved. No publication, account/provider write, analytics change or Git operation is included.

## Why these pages

The existing eight field guides already answer general “how to play” searches. This batch adds narrower questions with a natural next action: solve a specific problem, try the relevant game, then install if it suits the visitor. Each page has original explanations checked against this implementation, rather than borrowed competitor descriptions. These are editorial opportunities informed by public search results and product fit; no keyword-volume, ranking or conversion estimates have been obtained.

| Page under `/discover/` | Search intent | Useful answer | Next action |
| --- | --- | --- | --- |
| `offline-games-no-ads/` | Offline puzzle games, games without Wi-Fi or ads | Game choices, offline preparation checklist, local-resume limits | Four game choices; play Pairs; installation help |
| `install-games-phone-computer/` | Install games on iPhone, Android or computer | Browser-specific steps, missing install command, offline/save checks | Open Solitaire; installation help |
| `solitaire-draw-1-vs-draw-3/` | Turn 1 vs Turn 3 Solitaire | Waste-packet example, beginner choice, shared rules | Play Solitaire; full guide |
| `solitaire-no-more-moves/` | Stuck in Solitaire, no more moves, can every deal be won | Stock/tableau checklist, useful empty columns, Hint/Undo limits | Play Solitaire; draw-mode comparison |
| `mahjong-free-tiles/` | Why a Mahjong tile is blocked or a pair will not match | Cover/side checks, matching exceptions, useful pair choices | Play Mahjong Solitaire; full guide |
| `sudoku-notes-and-candidates/` | Sudoku pencil marks, notes without guessing | Candidate elimination, singles, pairs and updating notes | Play Sudoku; interactive first-move lesson |

No standalone near-duplicates for each device, spelling variation or game keyword. Existing guides remain the general rules pages. No health claims, fictional ratings/reviews, fabricated author expertise or invented App Store/native downloads. “Download” intent is served through the actual browser-installed web app, with honest first-visit/offline requirements.

## Implementation

- Content: `src/editorial/searchArticles.ts`; rendering: `SearchArticleBody.tsx` and the existing editorial frame.
- Discover's hero, eight field guides and original three reading cards retain their layout. A further section reuses the same reading-card grid. No new CSS or homepage navigation is needed.
- Contextual links connect Discover, relevant game guides, related questions, playable games and installation help. New pages link back into the existing library rather than forming orphan search pages.
- Each page receives unique title/description, self canonical, English/x-default alternates, social tags, Article and breadcrumb structured data through the existing shared renderer, both initially and after navigation.
- Every article is present in production HTML before JavaScript runs. All six routes join the sitemap, aliases/301 redirects and offline precache automatically. The sitemap now contains 27 public URLs. Private utility screens remain noindex; the existing preview/deployment-host indexing protections remain.
- All articles expose a direct free-play action and installation help. Related reading is limited to relevant articles rather than linking the entire catalogue on every page.
- Corrected the comfortable-play article's obsolete claim that cloud saves are unavailable; readers are directed to check optional account sync status and preserve/export local records.
- Updated independent SEO route expectations and the existing editorial runner's obsolete homepage/navigation selectors. `npm run test:organic-discovery` checks the six acquisition routes, initial content, real article-to-game/Back/install navigation and captures three current renders.
- No analytics or event collection was enabled. The existing disabled aggregate-measurement port remains disabled.

## Validation

Evidence is isolated under `evidence/organic-discovery-20261214/`; historical milestones are untouched. All checks passed: 409 application/function tests, typecheck, lint, production build, built SEO verification, existing all-game/offline/update browser suite, existing eighteen-route editorial browser suite (94 responsive/enlarged-text layouts), focused acquisition paths and eight permanent Solitaire design groups. Three actual browser screenshots were inspected: the complete desktop Discover library and phone views of the offline-game and Solitaire draw-mode articles. New article renders contain approximately 480–520 words each including headings/navigation, with the substantive answer available before JavaScript. `verification.json`, raw check logs, `editorial/browser-checks.json` and `acquisition-checks.json` record the evidence.

An initial editorial run timed out in CDP navigation while browser suites ran concurrently. The sequential rerun passed completely without changing application code. This is a test-environment observation, not evidence of a live-site failure.

## Publication and measurement

The batch is local and reviewable. The roadmap's G10/G12 and current publication boundary still apply; this request does not deploy the work or include unrelated home/navigation changes. For any later approved release, compare against the latest active production artifact and preserve its account sync, live-star configuration, privacy settings and analytics-off state. Do not publish a default local build over a configured production deployment.

After the scoped publication is approved:

1. Confirm each new URL returns HTTP 200 with its own initial answer, matching canonical and no accidental production `noindex`. Verify the production sitemap and preview-host protections. Live readback was unavailable from this execution environment; local checks do not establish current production accessibility or indexing.
2. In the existing Google Search Console property for `https://playadfree.games`, submit or recheck `/sitemap.xml`. Inspect the Discover hub and one new page from each topic; request indexing where appropriate. Sitemap inclusion does not prove indexing or a ranking. Search Console was not accessed in this task.
3. After enough data accumulates, compare queries, impressions, clicks, CTR and landing-page position in 28-day periods. Look separately at the six URLs and their corresponding game guides. Improve an unclear title or an incomplete answer based on actual queries; avoid creating many similar pages just to cover wording variations.
4. Organic visits, game launches and completed web-app installs are distinct. Search Console can establish search discovery, not completed installs. There is no new installation attribution here. If aggregate conversion measurement is later requested, prepare the minimal proposal for owner review under the existing privacy policy rather than silently adding tracking.
5. Encourage relevant links manually: a small demonstration of the Sudoku first-move lesson for puzzle-learning communities; a useful no-Wi-Fi checklist for travel/offline-play discussions; or the game guides as teaching aids. Read each community's promotion rules and contribute the answer itself. No posts, messages, directory submissions or paid link activity were sent or authorised here. An owner-authored short demonstration can point directly to the most useful guide instead of every promotion pointing only to Home.

Review after roughly four weeks of real impressions, allowing longer for new URLs to become indexed. Prioritise answers visitors actually find and use before expanding the library.

## Research and methodology

Public research checked 14 December 2026. Search results informed intent selection, not demand forecasts. Game-specific controls were checked against source rules and implementations. Original examples are teaching fragments, not claims of full generated puzzle validity.

- [Google: helpful, reliable, people-first content](https://developers.google.com/search/docs/fundamentals/creating-helpful-content) — original, useful answers for the site's actual audience.
- [Google: SEO Starter Guide](https://developers.google.com/search/docs/fundamentals/seo-starter-guide) — descriptive pages, crawlable links, canonicalisation and discovery.
- [Chrome: use web apps](https://support.google.com/chrome/answer/9658361) — browser install flow and offline limitations.
- [Apple: turn a website into an app](https://support.apple.com/guide/iphone/turn-a-website-into-an-app-iph42ab2f3a7/ios) — Safari home-screen workflow.
- [Bicycle: Solitaire rules](https://bicyclecards.com/how-to-play/solitaire) — general Klondike context; ZenPlay source controls take precedence for its redeals and options.

Broader owner/device, artwork and release gates retain their existing status. Passing local checks does not approve deployment, prove indexing or establish traffic/download growth.
