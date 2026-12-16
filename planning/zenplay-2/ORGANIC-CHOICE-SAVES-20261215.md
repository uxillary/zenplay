# Game choice and account-free saves — 15 December 2026

**Publication update — 15 December, 20:57 UTC:** the owner approved publication and these updates are now live. See [verified release and scope](SEO-PUBLISHED-20261215.md). The implementation-stage status below is historical.

This batch improves the existing game-choice article and adds two distinct search answers. Homepage, shared navigation, game layouts, engines, preferences and persistence code are unchanged. Earlier search cards retain their order.

## Useful additions

| Page | Intent and result |
| --- | --- |
| `/discover/choosing-a-game/` — existing URL | Help a visitor choose a game through Cards, Logic & planning, Matching, Words, Geography or Two players, with an optional local-resume filter |
| `/discover/sudoku-vs-word-search/` | Compare number deduction and word finding, explain that Sudoku does not require arithmetic, and provide direct paths into both games |
| `/discover/browser-game-saves/` | Explain account-free local saves, why progress can differ across profiles/installations, and checks to make before clearing anything |

Public searches showed game-choice, Sudoku-alternative/comparison and browser-save questions. These are intent observations, not keyword-volume or ranking forecasts. Existing guides retain the general rules, controls and offline-install topics; the new articles answer narrower questions.

## Chooser implementation

`GameChooser.tsx` replaces the previously hard-coded comparison list inside the existing article. Its default state retains the eight original illustrated rows, titles, descriptions and relative order, then adds the current FreeCell option. Existing 64px icons and the `.zp-game-comparison` layout are reused. The article's frame, heading and visible reading-card title remain.

Controls add a type filter, a labelled local-resume checkbox and Reset. Each match has Play and Guide links. The checkbox checks actual catalogue support; Flags and Noughts & Crosses are session-only. A combination such as Two players plus local resume produces an honest empty state with a way to reset, rather than inventing a match.

Choices are React state on the article only. They do not write to settings, saves, localStorage, an account, a URL/query parameter or analytics. They are simple browsing filters, not a suitability score, health assessment or personalised ranking. The initial server-rendered page contains all nine games and their real links before JavaScript runs. Buttons work with normal keyboard activation, and match counts are announced through a status region.

New styles select `.zp-editorial .zp-chooser-*`; the original comparison-row CSS and game styling are not changed. The current nine-game catalogue is the qualification scope. Any later release excluding a local game must use matching chooser/copy/routes for its approved catalogue.

## Content and SEO

- New article copy is in `choiceAndSaveArticles.ts`. Both pages use the existing static renderer, metadata, self canonical, social tags, English alternates, Article/breadcrumb data, aliases and offline precache.
- The two routes join the sitemap, which now contains 41 public URLs: Home, nine games and 31 editorial routes. Private utilities, dated player records and previews retain their indexing protection.
- The existing chooser page receives a specific search title and summary while keeping its visible heading and URL. Links in the new comparison and save guide lead to it; relevant game guides also link to the new answers.
- The Sudoku comparison describes actual controls and hint behaviour, uses original teaching examples and makes no claims about intelligence or health benefits.
- The save guide distinguishes a local board from optional supported online continuity. It does not guarantee data recovery, promise that every game syncs, or suggest clearing data as a troubleshooting experiment. The MDN browser-storage reference is linked in the page.
- Corrected the older comfortable-play article's implication that its local data controls offered a portable export. Those controls deliberately remove selected local records; inspecting sync status and preserving the current storage context is different from creating a backup.
- No crawler exceptions, paid listing, provider configuration or tracking service is added. A browser installation remains the app-download route, explained through the existing installation guide.

## Verification

New evidence belongs in `evidence/organic-choice-saves-20261215/`; previous milestones remain intact. Final passes: all 437 unit tests, production build/typecheck, relevant lint, generated SEO, focused acquisition checks and all eight permanent Solitaire design groups. The chooser and both new articles were reopened successfully with networking disabled. Two final screenshots were inspected. The current sitemap has 41 public URLs.

The broader existing 31-route editorial suite did not complete: runs encountered CDP navigation timeouts, and one reached a guide-to-Sudoku pointer-action wait before failing. It remains unverified for this batch; no full-suite or full-site browser acceptance is claimed. This does not erase its earlier accepted evidence, and no gameplay code was changed to force the check through.

The acquisition runner checks eighteen search links, two new article routes, and the existing chooser's nine-game initial state, Cards results, resume-filter empty state, Reset, Enter-key activation of Matching and actual Pairs/Back navigation. It also checks the new save article's route into Solitaire and installation help, plus offline reopening of all three edited/new surfaces. Unchanged calculator/one-page print evidence is reused from previous milestones; the wider acquisition mode remains available with `ZENPLAY_ORGANIC_ALL=1`. Only two captures are taken: the filtered chooser on desktop and the save guide on a phone.

The runner uses the repository's native Enter event pattern, permits browser Back to restore in-memory filters, and centres a restored footer link before pointer activation. These are fixture corrections, not changes that persist choices or weaken the page's initial nine-game/static-link checks. Additional diagnostic phases are logged for future navigation failures.

No unit tests are added merely to duplicate a small array filter or editorial copy. Existing initial-HTML parity tests and real browser interactions cover the meaningful new behaviour.

## Distribution and measurement

The chooser is a useful destination for a general “which game?” recommendation; a specific rules question should still link to its exact guide. The Sudoku/Word Search comparison can accompany an explanation of the different first moves. The save guide can answer an actual support question before offering a free game, without claiming to recover erased data. These are possible relevant uses, not authorisation to post or contact anyone. Nothing is sent or published here.

All SEO batches remain local unless a separate release record says otherwise. An approved publication candidate must preserve the latest production configuration and exclude unapproved unrelated work. Source coverage now includes eighteen targeted search resources plus the original reading and game guides. Publication, public response/indexing checks and genuine query feedback are the next measurable traffic milestone.

After an approved release, verify HTTP/canonical/robots responses and inspect the sitemap and representative pages in the existing Search Console property. Compare actual queries, impressions, clicks and CTR over roughly 28-day windows once sufficient data exists. Search discovery, game launches and completed browser installs are different outcomes. No new conversion attribution or analytics is enabled in this task; indexing, traffic gains and downloads are not established by local tests.

## Research

Checked 15 December 2026. The descriptions and examples are original and checked against ZenPlay's public rules, game catalogue, Settings/local-data controls and save boundaries.

- [Google: helpful, reliable content](https://developers.google.com/search/docs/fundamentals/creating-helpful-content) — original useful answers for the actual audience.
- [MDN: browser storage and eviction](https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria) — browser storage lifetime, private contexts and eviction background.

No commit, push, deployment, hosted write, promotion, new paid service or payment/analytics change is included. Existing owner/device and release gates remain separate.
