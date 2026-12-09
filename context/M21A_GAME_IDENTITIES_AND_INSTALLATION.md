# M21A — Game identities and installation

Date: 2026-12-03 (Europe/London). Branch: `codex/m20b1-seo-vertical-slice`.
Status: implemented and verified locally; physical-device and artwork acceptance pending.

## Architecture findings

- `src/app/gameCatalogue.ts` supplies the eight stable IDs, display names, descriptions, slash routes and resume capability. `gameRegistry.ts` adds the existing save readers. `navigation.ts` owns canonical paths, aliases and history restoration.
- React 19/Vite 7 use `scripts/seoPrerender.ts` and `src/seo/render.tsx` to produce thirteen canonical documents and a 404 before Workbox hashes their final HTML. SEO titles, canonicals, JSON-LD, sitemap, robots, indexing policy and exact aliases remain intact.
- `vite.config.ts` uses vite-plugin-pwa `generateSW` with prompt registration. Root manifest ID/scope/start URL stay `/`; its name, colours, original PNG/SVG/maskable assets and Apple icon remain unchanged. There is still one root `/sw.js`; no added domain, application bundle or per-game worker.
- `src/app/App.tsx` keeps lazy games and the existing user-controlled update/offline notices. A waiting update does not reload active play. The existing worker has no SPA navigation fallback and caches no account/API responses.
- IndexedDB remains `zenplay-local`, version 1, with `gameSaves` and `statistics`. Six games resume; Flags and Noughts & Crosses retain their existing non-resuming behaviour. Save envelopes, sessions, statistics, pending-write queues, local profile, accessibility settings, Simple Mode, themes, scaling and optional Supabase accounts are retained.
- The M21B.1 shared workspace already provides a closed native Help disclosure without unmounting the board. This is the installation discovery surface; no new board control, banner or modal was added.

## Source artwork and generation

Sources are preserved in `assets/source/game-icons/`. Both were visually inspected. **v2** is 1774 × 887 with the requested eight icons. **v1 differs from the brief:** it contains eighteen labelled icons, including unsupported games, rather than the stated 4 × 2 arrangement; it is reference-only.

`scripts/generate-game-icons.mjs` reads the real catalogue and invokes `scripts/generate-game-icons.py`. The Python script records eight individually measured exclusive crop rectangles, asserts the inspected source dimensions and rejects missing game mappings. It does not divide the sheet into equal cells. Native masters retain the roughly 405–411 × 405–408 source dimensions and proportions; scaling uses uniform Lanczos resampling on a square transparent canvas. The 512px rasters are upscales and **do not acquire genuine detail**.

An antialiased rounded mask trims sheet background/gutters at the measured frame edges. Native transparent masters are in `assets/generated/game-icons/<id>.png`. No generated assets overwrite the source sheets.

Production assets are in `public/icons/games/<id>/` (80 files total):

- `favicon-16.png`, `favicon-32.png`, `favicon-48.png`, plus a three-size `favicon.ico`.
- `apple-touch-icon.png` (180 × 180, opaque).
- `icon-192.png`, `icon-512.png` (standard artwork with transparent external corners).
- `icon-192-maskable.png`, `icon-512-maskable.png` (separate opaque RGB artwork).
- `artwork-128.png` (optimized-size lossless PNG for 64 CSS-pixel library images, empty alt text beside the existing game names).

Apple/full-bleed and maskable variants remove the baked rounded frame using an inner crop and feather its background into a matching opaque colour field. They do not place the original rounded plate inside another rounded plate. Apple artwork uses 90% of the canvas; maskable artwork uses 54%, so even its square corners fit inside the central 40%-radius circle (`.54 × √2 / 2 < .4`). Tests decode actual maskable PNG pixels and verify opaque format and an unchanged background everywhere outside that circle.

Regenerate with supported Node (verified 24.22.3), Python 3 and Pillow (existing local Pillow 10.4.0 was used):

```powershell
# Only needed if the normal python command is unavailable:
$env:ZENPLAY_ICON_PYTHON = 'C:\Users\trigg\.pyenv\pyenv-win\versions\3.10.9\python.exe'
npm run generate:game-icons
```

No npm dependency or lockfile change was needed. Python/Pillow are authoring prerequisites, not runtime or ordinary build requirements. A second generation produced identical hashes for all masters/production assets and left both source hashes unchanged. The single acceptance contact sheet is `context/M21A_ICON_CONTACT_SHEET.png`; no browser screenshots were generated for this milestone.

### Artwork needing owner review

- Word Search visibly contains **PLAYZ**, alongside GAMES, WORDS and SEARCH. It is part of the supplied artwork and has not been silently repainted.
- The source contains stylised card lettering, the Mahjong character/tiles and illustrative flags; approve those details and the small-size recognisability rather than treating them as authoritative game/flag diagrams.
- Approve the deliberately conservative maskable artwork size and the feathered full-bleed backgrounds in the contact sheet, including the removal of decorative frames. Faint differences between the source texture and extended background can remain visible at large sizes. No white/dark sheet corners were found in the inspected output.

## Identity registry and manifests

The catalogue now contains an `identity` for every game. `src/app/applicationIdentity.ts` supplies shared types, derived paths, the unchanged root identity, link/meta descriptors and `manifestForGame`. `routeIdentity.ts` selects the game identity only on a registered game screen and restores ZenPlay for Home, utilities and errors. Display names are unchanged except that the catalogue now accurately calls Mahjong **Mahjong Solitaire**, with **Mahjong** as its short app name; Noughts & Crosses uses **Noughts & Xs** as its short name.

| Stable game ID | App ID / start URL / manifest scope | Manifest location |
| --- | --- | --- |
| solitaire | `/games/solitaire/` | `/games/solitaire/manifest.webmanifest` |
| sudoku | `/games/sudoku/` | `/games/sudoku/manifest.webmanifest` |
| pairs | `/games/pairs/` | `/games/pairs/manifest.webmanifest` |
| word-search | `/games/word-search/` | `/games/word-search/manifest.webmanifest` |
| noughts-crosses | `/games/noughts-crosses/` | `/games/noughts-crosses/manifest.webmanifest` |
| fifteen | `/games/fifteen/` | `/games/fifteen/manifest.webmanifest` |
| mahjong | `/games/mahjong/` | `/games/mahjong/manifest.webmanifest` |
| flags | `/games/flags/` | `/games/flags/manifest.webmanifest` |

Each manifest has a stable unique ID, truthful catalogue description, name/short name, direct canonical start URL, standalone display, orientation, shared cream/green document colours and four explicit standard/maskable PNG entries. The existing SEO title remains the browser document title; application-name and Apple app-title metadata express the app identity.

`seoPrerender` serves game manifests during development and emits them during production build before Workbox revisioning. They are generated from the catalogue, not maintained as eight unrelated JSON copies. The initial production HTML contains exactly one correct manifest and Apple icon plus the game ICO/16/32px favicons. `updatePageMetadata` replaces those same identity links during in-document navigation, including history and return Home. Canonical and SEO logic are preserved. The root Vite manifest continues to be generated by its original configuration.

Adding a game requires the normal catalogue/engine/route integration plus a new measured crop entry (or extending the generator for a separate source icon). Identity paths and manifest generation require no eight-way switch. Keep issued manifest IDs stable if routes ever change; the regression snapshot intentionally catches accidental ID changes.

## Caching and performance

Workbox additionally precaches `.webmanifest` files and the smaller game icons. All previous scripts, boards, cards, flags and document caching remain. The 512px game installation images are explicitly excluded from precache; an exact known-game/filename NetworkFirst rule fetches them only on demand into the **same worker's** `zenplay-game-install-icons` cache. This refreshes requested artwork online after updates and falls back to the last copy offline. Only successful static image responses are cached. This adds no separate save system or private-response caching.

The final build has **325 precache entries**, **7,110,881 unique precache bytes** (about 6.78 MiB). Large 512px game artwork is absent after Home-only readiness and becomes available offline once requested. First-time installation itself still needs connectivity if those large icons have not yet been fetched. Normal gameplay HTML does not render 512px artwork. The library loads only its 128px files and keeps its existing layout, text, focus and accessible names.

## Installation UI and compatibility

`InstallHelp` lives inside every game's Help. It provides iOS Share instructions, Android and desktop menus, shortcut-versus-app wording, browser fallback, offline readiness and storage continuity guidance. In a standalone window it says only that this is an app window; it does not infer that the currently selected game is independently installed.

`useInstallation` handles a real `beforeinstallprompt` only for the document's original manifest identity. An event does not identify its manifest, so any identity-changing SPA navigation permanently invalidates that document's deferred prompt, even after Back. A normal fresh-page link lets the browser reconsider the correct manifest and awaits that game's pending-write barrier before reloading. Modified/new-tab clicks retain native link semantics. Accepting a prompt reports **installation requested**, not success. Only the browser's `appinstalled` event reports completion, without asserting which OS installation now exists. No install inventory is guessed.

Official-source findings (reviewed 2026-12-03; capabilities remain browser/version dependent):

- [Chrome's manifest ID documentation](https://developer.chrome.com/docs/capabilities/pwa-manifest-id) explains stable IDs and same-URL distinct identities. IDs do not guarantee every browser will expose multiple installs.
- [Chrome/web.dev same-origin PWA guidance](https://web.dev/articles/building-multiple-pwas-on-the-same-domain) describes nested-scope installation-promotion suppression and link capture. Game scopes do not overlap each other, but all are nested within root ZenPlay's unchanged `/` scope. Installing root ZenPlay can suppress a game's install prompt; the browser may offer only a shortcut or open the outer app. Separate origins would change storage/architecture and are outside this request. This implementation preserves the requested root identity and documents the limitation.
- The same guidance documents shared origin storage/quota in Chromium and that uninstalling with **clear site data** can affect the other apps. Separate icons are not save-data isolation. Do not clear site data when checking removal/continuity.
- [WebKit's web-app improvements](https://webkit.org/blog/13966/webkit-features-in-safari-16-4/) document manifest IDs and multiple Home Screen copies. [Apple's iPhone instructions](https://support.apple.com/guide/iphone/open-as-web-app-iphea86e5236/27/ios/27) describe Share/Add to Home Screen. Menu wording and Open as Web App controls vary with OS version. iOS does not provide the Chromium prompt API.
- [WebKit's storage report and maintainer explanation](https://bugs.webkit.org/show_bug.cgi?id=181849#c3) describe Home Screen apps as isolated from Safari by design. Treat separate installation saves, settings, profile and auth state as a real platform limitation; do not promise migration or universal sharing. Exact current-device sharing and persistence require the checklist below. No transfer protocol, login copying or new synchronization service was added; existing optional accounts do not sync local game saves.

## Verification

Environment: Windows; Node **24.22.3** selected through a process-local PATH because the shell default is older Node 22.2.0; npm **11.21.3**; existing Pillow **10.4.0**; disposable headless Edge **158.0.4370.45**. No machine-level runtime/configuration change.

### Automated regression tests

`npm test`: **235 passed, 0 failed**. Includes 230 existing tests plus four identity/asset/manifest/safe-zone contracts and one all-route initial-HTML identity test. Covers stable IDs, real routes/scopes, references, sizes, ICO entries, master resolution, decoded maskable pixels, unchanged root identity and initial metadata. Existing save/settings/pending-write/SEO tests pass.

### Typecheck

`npm run typecheck`: passed. Production `tsc -b` also passed.

### Lint

`npm run lint`: passed.

### Production build

`npm run build`: passed. Existing Browserslist-age advisory remains; no dependency update was introduced for that unrelated notice.

### Production identity verification

`npm run verify:game-identities`: passed. Checks all final manifests against the registry, route metadata, root fields/icons, icon resolution, offline manifest revisions and exclusion of large game icons from precache.

### SEO verification

`npm run verify:seo`: passed. Final-HTML Workbox revisions, all thirteen canonical pages, 404, aliases, sitemap/robots, JSON-LD, indexing, real responses and lazy offline game assets retain their existing checks.

### Local browser verification

`npm run test:seo-browser`: passed on disposable headless Edge. Includes no-JavaScript metadata and native Help for all pages; native manifest parsing through DevTools; SPA/Back/Home identity restoration; synthetic deferred-install accepted/completed handling and stale-prompt rejection; fresh-install-page reload waiting for a delayed real save; all eight real game actions; six save/Continue/statistics formats; settings/profile and pending writes; default/Simple Mode widths 320/390/768/1440; keyboard/focus, touch/mouse Solitaire and reflow checks. Offline testing covers Home-only cache setup, all eight game and four utility launches/reloads/aliases, manifest/192px icon responses, large-icon demand caching, private-response exclusion and the existing waiting-worker/Later/Update now flow. No runtime exceptions or console/hydration warnings. Synthetic events validate UI handling only, not OS installation. Screenshot capture is opt-in with `ZENPLAY_TEST_SCREENSHOTS=1`.

### Git checks

`git diff --check`: passed. Continued on the existing branch with an initially clean working tree. No version bump, commit, push, merge, production deployment, new service, tracking or paid tool.

## Physical-device acceptance — outstanding

Use a separately approved stable HTTPS test origin before release. Record OS/browser versions, install order, names/icons, observed storage behaviour and any unavailable options. Do not treat browser emulation as device certification.

- [ ] **Android Chrome:** install Solitaire and Sudoku individually; repeat with all eight games. Check names/icons, app versus shortcut status, cold direct launch, suspend/resume and offline cold launch after readiness.
- [ ] **iPhone Safari:** Share → Add to Home Screen for two games and root ZenPlay; confirm Open as Web App where offered, correct title/icon, direct/offline launch and separate-copy behaviour. Compare original Safari saves/preferences/sign-in against each Home Screen copy; retain original data.
- [ ] **Windows Edge or Chrome:** use a normal disposable browser profile, inspect actual install availability, install two games, and check Start/apps-list icons, names, direct launch and window navigation outside each narrow scope.
- [ ] **Install order:** games first then ZenPlay, and ZenPlay first then games. Record suppression, shortcut fallback and link capture; do not report independent installs if the browser only created tab shortcuts. Verify multiple individual games coexist where supported.
- [ ] **Continuity:** make identifiable moves in all six resumable games, compare sessions/statistics, accessibility preferences, themes, scaling and Simple Mode across browser/root/game installs. Flags and Noughts & Crosses need no new resume support. Test optional sign-in without assuming cross-container sharing.
- [ ] **Updates:** perform the existing M20C stable-origin two-release/different-assets test with root and two game windows open. Confirm no active-game interruption, explicit Update now and retained positions/settings/offline direct launches.
- [ ] **Removal:** remove one installation without clearing origin data, verify the others still launch and retain saves, then reinstall. Review platform-specific data-removal options separately with disposable data; clearing origin data can affect every game.
- [ ] **Artwork:** approve the contact sheet, source PLAYZ lettering, tiny favicons and actual OS circle/squircle masks before release.

## Remaining work and next step

Physical Android/iOS/desktop OS installation, Safari/Firefox-specific behaviour, real screen readers and stable-origin two-release installation updates remain unverified. No real account lifecycle was exercised. Existing M20C release gates still apply. Owner decisions are artwork acceptance (especially PLAYZ and full-bleed treatment) and whether the documented same-origin install/storage limitations are acceptable. Recommended next step: review the contact sheet, then run the physical checklist on an authorized stable test origin. Deployment/release requires separate authorization.
