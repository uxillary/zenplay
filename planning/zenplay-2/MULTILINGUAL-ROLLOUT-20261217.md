# Multilingual rollout — Spanish, French and German

17 December 2026. **Planning only.** The owner selected Spanish, French and German and requested the full rollout plan before site changes. This document proposes the work; it does not approve implementation or publication. English remains the source edition. Existing ZP10/G10 and release gates remain separate.

## Intended result

Visitors can choose English, Español, Français or Deutsch and use the same illustrated ZenPlay site: find a game, understand its rules, play, resume, change accessibility settings, browse their records and read guides in their chosen language. Language changes preserve their actual games and progress. Complete translated public pages have their own searchable URLs and work offline once downloaded.

Keep the accepted homepage, game layouts, artwork and concise visual navigation. Translate the existing experience rather than adding a new language landing-page design. Language names, rather than national flags, identify editions. Start with general `es`, `fr` and `de`; country-specific editions are outside this rollout.

## Verified local starting point

The current source checkout contains 60 canonical page routes plus the generated 404 document. This is a **local inventory**, not a claim about the deployed site:

| Surface | Current size | Translation work |
| --- | --- | --- |
| Homepage and Discover | 2 routes | Hero, catalogue, starting choices, shelves, links, descriptions and navigation |
| Games | 10 routes | Setup, controls, status, completion, Help, hints, accessibility labels and errors |
| Illustrated guides | 10 routes | Rules, examples, captions, strategies, related reading and metadata |
| Discover articles | 27 routes | 3 original supporting articles and 24 search articles, including interactive lessons and printable resources |
| Utility/personal pages | 11 routes | Daily, journeys, Collections, Achievements, Journal, Settings, Profile, Support, Install, privacy and star terms |
| Shared system experience | Across routes | Loading, failed saves, recovery, offline/update prompts, account/sync messages, confirmations and exports |

49 of these routes are intended public/indexable equivalents; the 11 utility routes remain noindex. Full parity would create 180 additional canonical documents across three languages, of which 147 would be public/indexable. Generate from the actual release manifest rather than hard-coding these counts as the site grows.

Existing foundations:

- `src/i18n/languages.ts` already registers all four languages, but only English is reviewed/published. Its message catalogue is a small seed, not an extracted interface.
- `LanguageSelector.tsx` persists a device-local preference, handles unavailable storage and disables draft languages. It currently appears in the editorial footer.
- `src/app/navigation.ts` accepts only existing English routes. Locale prefixes are not implemented.
- `src/seo/render.tsx`, `Bootstrap.tsx` and `main.tsx` prerender and hydrate an English shell before loading the browser app. Both renders must receive the same locale.
- `src/seo/publicContent.ts` owns shared rules/tips, metadata and structured data; `Editorial.tsx`, article modules and interactive components contain additional English copy.
- `scripts/seoPrerender.ts`, `src/seo/discovery.ts` and `vite.config.ts` already share route generation, metadata, sitemap, aliases and offline documents. Extend this pipeline instead of building a second site.
- Date/number helpers exist, but Daily, Journal, profile and payment surfaces also use hard-coded English or browser-default formatting.
- `src/sync/browserData.ts` does not include the language preference in its captured storage keys. Preserve that device-local boundary.
- The checkout has substantial unrelated local UI/editorial work. Keep it intact and identify the exact implementation/release baseline at each milestone.

## Proposed language and URL contract

1. Keep existing English URLs: `/`, `/games/sudoku/`, `/guides/sudoku/`. Add `/es/`, `/fr/`, `/de/` prefixes for complete equivalents. Keep existing route slugs initially; translated page titles and copy provide the language experience without another slug migration.
2. An explicit locale URL determines the public document language. Existing unprefixed public URLs remain English, even with a saved non-English preference. Do not silently vary their crawler-visible content or automatically redirect by browser language. Offer the saved/browser edition through the chooser; manual selection navigates to the matching available URL.
3. Retain the existing `auto` preference as a suggestion based on the full ordered `navigator.languages` list, with regional tags falling back to the supported base language. Explicit user choice wins over browser suggestions; unsupported/corrupt preferences fall back safely. Language URLs still win when following a shared link, without overwriting a saved choice just by visiting it.
4. Keep the same game/lesson, meaningful query parameters and anchor on manual switching. Preserve Daily date/version, journey week/trail/step and showcase links; do not append arbitrary query strings to canonicals. Back/Forward, modifier clicks, direct links and 404 handling must remain correct.
5. Use per-language **and per-route** readiness, replacing the current language-wide publication assumption. A draft, translated, reviewed and releasable status should distinguish completeness from approval. Public alternates must be generated only for complete released equivalents. Unknown/unreleased locale paths remain genuine 404/noindex pages.
6. During staged rollout, unavailable content links go to the actual English route with a short translated “English” label and appropriate language markup. Do not generate an English article under a Spanish/French/German URL. The chooser indicates when the current page lacks a translated equivalent; choosing the edition home is an explicit alternative, not a silent jump.
7. Put one compact chooser in the existing shared navigation and Settings. Retain the editorial access point where useful without duplicate controls or a new promotional section. Its own label/options, focus and temporary-storage message must be translated too.

Separate language URLs and visible language links follow [Google's multilingual guidance](https://developers.google.com/search/docs/specialty/international/managing-multi-regional-sites). Readiness rules are a ZenPlay quality policy, not a claim that search engines certify translation quality.

## Implementation approach

Use one typed message catalogue per language with namespaces for common interface, home, each game, personal pages and system/account messages. Keep full sentences and named placeholders; avoid constructing translated sentences from English fragments. Use `Intl.PluralRules`, `Intl.NumberFormat` and locale-aware date formatting. Keep challenge/journal date boundaries in UTC and label them accurately; language is not a timezone change. Retain GBP amounts and the existing purchase rules.

Use React components for links, emphasis and interactive instructions, never unchecked translated HTML. Keep long editorial content as structured locale data/modules with stable content IDs. Share artwork, puzzle examples, lesson logic and layouts; translate their captions, visible labels, accessible names, feedback and print text. Load dictionaries by the existing route/game boundaries so a language does not require four copies of every article in the initial JavaScript.

Establish a small glossary before bulk translation: game names, Undo, Hint, deal, stock, waste, foundation, free cell, candidate, notes, collection, Daily Table and weekly journey. Adapt natural game names per language without changing IDs or the approved card ranks/artwork. Draft translations can be prepared locally; do not describe them as native-reviewed without that review.

Each translation record needs its English source revision and review status. Changed English copy marks the matching translation stale. Check missing/extra keys, placeholder parity, plural branches and route dependencies automatically. Runtime English fallback is a recovery mechanism; missing required messages block release of the affected route rather than quietly shipping a mixed-language page.

## Milestones and acceptance

| Stage | Concrete deliverable | Completion evidence / review point |
| --- | --- | --- |
| **ML01 — foundation and local pilot** | Typed catalogues, locale context, route/readiness manifest, locale-aware prerender/bootstrap/navigation, chooser and formatting. Extract the shared shell, home/catalogue and a complete Sudoku vertical slice including setup, gameplay, Help, completion and its guide. Produce all three draft editions locally. | Original English stays stable; first render hydrates cleanly; direct links, language switching, missing/storage fallback and exact saved Sudoku state pass. Inspect Spanish home, long German controls and French guide. Owner reviews composition; translation review is recorded separately. No public language enablement. |
| **ML02 — all game interfaces** | Extend to Solitaire/FreeCell, Mahjong, Pairs, Fifteen, Noughts & Crosses, Flags, Nonograms and Word Search interface. Translate rules, hints, errors, screen-reader announcements and keyboard instructions. | One real interaction per game/language; representative real completion/resume and accessibility checks. Run permanent Solitaire regression and the relevant existing gameplay/browser suites. Preserve Simplified faces, vertical indices, courts and drag composition. Word Search vocabulary remains explicitly English until ML05. |
| **ML03 — full player experience** | Daily/journeys, Collections, Cabinet, Journal, Settings, profile/showcases, account/sync/recovery, install/offline/update and support messages. Translate generated personal cards and other user-facing exports; preserve machine-readable save formats and player-written names. | Identical IDs, dates, outcomes, totals, ownership and saves across switching/reload. Verify confirmations, sync conflict/recovery flows, offline navigation and exported text. Existing payment availability/eligibility stays unchanged. |
| **ML04 — guides, discovery and trust pages** | Complete all ten guides and all 27 articles in batches: core rules/comfort/save guidance first, strategies/interactive lessons second, printable resources third. Translate Discover shelves and cross-links. Cover privacy, support, account deletion, payment terms and order-document presentation from the current approved source. | Every published route has complete body, labels, metadata, schema and related links. Lessons keep their correct answers; printed A4/Letter pages keep readable instructions/solutions/QR destinations. Review sensitive policy meaning separately; do not change governing terms, seller details or immutable historical order records. |
| **ML05 — language-dependent game content** | Reviewed Spanish/French/German Word Search banks with explicit language/version/content IDs, localised theme names, alphabet rules and deterministic fixtures. Translate all Flags country/region labels and learning memory hooks against existing country IDs. Translate Nonogram picture names and progression/reward descriptions where still outstanding. | New word puzzles are solvable, each word fits and accents/letter selection are consistent. Existing English puzzles and archive fixtures remain byte-for-byte deterministic. Changing interface language never replaces an active puzzle. New puzzle language is an explicit new-game choice. |
| **ML06 — complete-edition qualification** | Native-language terminology/copy review and complete route coverage per language; release manifest, offline size report, installed-app handling, representative physical-device review and rollback candidate. | No unresolved required translations or known save/navigation defects. All generated routes/alternates validated automatically. Focused browser evidence plus final relevant integration checks; owner accepts editions and reviews the exact proposed publication scope. |
| **ML07 — authorised publication and maintenance** | After separate release approval, publish the exact reviewed frontend candidate, verify live HTML/navigation/offline/update and submit the updated sitemap when authorised. Keep a rollback artifact and language coverage report. | Public statuses, canonicals and reciprocal alternates match the candidate. Existing private routes stay noindex; saves/install identities remain. Search Console submission is reported separately from indexing. Later English changes flag affected translations for review. |

These stages are sequential implementation units, not seven permission prompts. Once implementation scope is authorised, proceed within it; pause at requested owner review points and existing publication gates. Default public rollout is complete editions after ML06. If earlier game-only editions are requested, define and approve that smaller public scope with explicitly labelled English-only reading/content boundaries. Local milestones can be reviewed without publication.

## Puzzle, saved-data and artwork boundaries

Locale must never enter an existing `GameId`, active-save key, completion/event ID, challenge seed/version/date, journey trail/step, entitlement or country ID. Preserve unknown/future save versions. Do not sync the local language preference or change database contracts as a side effect of translation.

Current Word Search saves store `puzzleId` and `foundWords`; bundled grids use English word banks. Existing saves continue resolving their original grids, with an honest puzzle-language label. New banks need new content IDs and a deterministic alphabet/normalisation policy covering Ñ, accented letters, umlauts and ß. Choose that policy with reviewed word lists before generation; do not strip accents inconsistently or translate a solved word independently of its grid. Starting a new puzzle follows the existing explicit new-game/save replacement behaviour.

Daily and weekly V1 archives retain their original English vocabulary and frozen challenge definitions. Explain this boundary in the translated interface. Any new language-specific Daily/weekly programme needs an explicit new version/content contract; do not overwrite earlier archives or grant duplicate progress for the same recorded challenge. Ordinary localised Word Search can ship without rewriting the historical programme.

Flags answers and comparisons use stable country IDs, with translated display text and reviewed memory hooks. Do not base question selection, seed order or correctness on translated names. Player-written names remain as entered. Decorative artwork is shared. Required diagram/print/export text is translated without modifying the accepted game-card artwork.

## Search, rendering and installed/offline behaviour

- Generate real translated HTML with matching `<html lang>`, headings, title/description, social text, breadcrumbs and structured-data `inLanguage`. Initial browser content must match the prerendered locale; only read device preferences after matching hydration. See [React's hydration contract](https://react.dev/reference/react-dom/client/hydrateRoot).
- Give each translated public page a self-canonical. Produce reciprocal `en`/`es`/`fr`/`de` alternate sets only for existing released equivalents, with the English equivalent as `x-default`. Use the same route manifest for the existing HTML and sitemap output; do not maintain separate hand-written sets. See [Google's alternate-page rules](https://developers.google.com/search/docs/specialty/international/localized-versions).
- Mirror current noindex/private protections for all locale utility routes and their slash/index aliases. Preview hosts remain noindex; unknown locale paths remain 404. Language translation does not change account/showcase privacy or add analytics.
- Bundle the published dictionaries and generated documents in the existing offline pipeline. Measure the added HTML/JS and installation cost before full release; reuse artwork/audio rather than duplicating it per locale. Keep account/API responses out of page caching. Never force an active game to refresh for a language or worker update.
- Preserve root and per-game manifest IDs and existing installed apps. **Existing per-game scopes are `/games/<id>/`; `/es/games/<id>/` lies outside that scope.** Root ZenPlay's `/` scope includes locale URLs, but individual game installs need a deliberate compatibility path. Proposed first solution: keep their existing in-scope start routes and honour the saved language in the standalone runtime after matching the English entry shell; ordinary public browser links still use deterministic locale URLs. Verify standalone detection, launch, switching, reload, offline use and app identity on actual devices. If reliable behaviour requires a scope/launch change, bring that concrete change for review rather than silently broadening every game scope or creating duplicate installs. [Manifest scope](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Manifest/Reference/scope) and [stable app IDs](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Manifest/Reference/id) explain the browser constraint.

## Proportionate verification

For each implementation milestone, check changed message/route contracts and actual affected interactions. Reuse the existing disposable browser harness and save fixtures; store evidence under a new `evidence/multilingual-mlNN/` directory. New work must not overwrite historical captures or the retained design studies.

Automate route/key coverage across all languages, then inspect a small representative set of real renders: 320/390px phone and desktop, long German text, French/Spanish typography, enlarged text, keyboard focus and contrast. Keep at most three new representative screenshots per milestone unless a concrete defect needs another capture. Preserve the visual-first composition; fix text wrapping and appropriate concise wording before changing approved geometry.

Run `npm run test:solitaire-design` for UI implementation milestones as required by the repository. When Solitaire or shared card/layout code is affected, follow the complete permanent design contract's verification rather than treating translated labels as permission to change geometry. Use the relevant existing navigation, gameplay, collection, Daily/journey, SEO and offline browser suites according to the changed surface. Before full-edition release, run the integrated unit/lint/build/SEO checks and relevant full browser regression once; repeat only for changes, failures or unresolved concerns. Existing English-only language/alternate assertions must become readiness-aware without weakening privacy, alias or save checks.

Owner visual acceptance, native-language review, actual device/screen-reader checks and technical pass results are distinct. No native-language reviewer has been established in this planning session; record reviewer availability before claiming a reviewed public edition. AI translation can supply drafts, not evidence of human review. Existing physical-device and broader release gates are not closed by this plan.

## First implementation handoff

**Recommended next work is ML01 only:** establish the shared foundation and show a complete local homepage → Sudoku → Help/guide journey in all three languages. That proves routing, wording length, saves and offline packaging before multiplying work across all articles. No translation service, new backend, paid tool, deployment, Git operation or change to commerce eligibility is needed for this pilot.

This planning delivery changes documentation only. No site source, language flags, public URLs, hosting, account data or saved games were changed, and no runtime tests or screenshots were needed for this document-only step. Inventory counts came from the current route catalogue; browser/device behaviour above is planned acceptance, not a completed result.
