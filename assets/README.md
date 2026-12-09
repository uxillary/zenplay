# Original game media

Keep editable masters and provenance/licence notes under `assets/source/<game>/<pack>/`; ship optimised browser files under the existing `public/cards/`, `public/flags/`, `public/icons/` or future `public/<game>/<pack>/`, `public/textures/`, `public/backgrounds/`, `public/audio/{effects,ambient}/`. `assets/generated/` remains build tooling output. Do not put images or audio in engine state, saved games or statistics.

Use lowercase hyphenated pack names and descriptive stable filenames. UI code resolves assets by a pack descriptor; game models retain semantic IDs. Solitaire's `ui/artworkPack.ts` supplies the existing court directory and format, and `--zen-card-back-image` already swaps backs. Pips, corner indices and the simplified/large-print fallback stay independent. Mahjong's `MahjongTileFace` and Pairs' `PairFaceIcon` already isolate visuals from matching rules; future art belongs behind those renderers, keyed by current tile/piece identity. No new asset selector or stored pack setting in ZP03.

| Media | Browser delivery convention |
| --- | --- |
| Cards | See the exact ZP04 brief below; retain vector pip and high-contrast fallbacks. |
| Mahjong / game pieces | Individual SVG or transparent WebP, consistent viewBox/canvas per pack, 2× intended maximum CSS size; labels and hit targets remain DOM text/controls. |
| Board textures | Seamless 512×512 WebP, ≤80 KB; low contrast, no embedded pieces, text or strong lighting; solid colour fallback. |
| Backgrounds | WebP ≤250 KB, 1920×1080 maximum; optional decoration without information. |
| Game illustrations | SVG or WebP, 4:3 at 800×600, ≤120 KB; keep critical imagery inside the central 80%; DOM title and alternative text. |
| Interface icons | Extend `GameIcon`'s 24×24, 1.65 stroke system; `currentColor`, decorative SVG with a text label on its control. |
| Sound effects | Masters WAV 48 kHz/24-bit; delivery Opus plus MP3 fallback, mono, ≤1 second/40 KB, restrained peaks (≤−3 dBFS). |
| Ambient audio | Seamless stereo master, 30–60 seconds; Opus + MP3 ≤1 MB/loop, no sharp transients, ≤−6 dBFS peaks. |

Future audio must load only after opt-in/user gesture, have separate effect/ambient volume and mute, suspend in background, and never be the sole feedback. ZP08 owns playback and caching policy; no audio is fetched or played in ZP03. Any new shipped raster/vector media must enter the current Workbox precache; audio requires a deliberate budget and offline test before addition.

## ZP04 owner artwork brief — exact handoff

**Recommended first delivery:** 12 original double-ended court faces and 2 backs. The existing vector system supplies A–10, so the owner need not generate 52 faces. Optional full deck: exactly 52 faces, one per rank/suit. No jokers. Do not replace existing files until owner acceptance.

- Master art: **720×1080 px**, portrait **2:3**, sRGB, PNG (opaque ivory face; no outer shadow or external margin). Vector equivalent: SVG `viewBox="0 0 360 540"`, self-contained, no scripts/fonts/external URLs. Current renderer is 360×540 internally and fits its 1:1.4 CSS card frame; review at the actual display ratio during ZP04 rather than changing layout silently.
- Court names: `jack_of_clubs`, `queen_of_clubs`, `king_of_clubs`, repeated for `diamonds`, `hearts`, `spades`. Supply 12 PNG masters; final delivery may be `.svg`, `.webp` or `.png` consistently within the pack (the descriptor selects the format).
- Optional numbered names: `ace_of_<suit>`, `2_of_<suit>` through `10_of_<suit>`. Optional full-face integration stays ZP04 work; the current renderer deliberately retains programmatic numbered pips.
- Court composition: rotationally symmetric/double-ended, central art with clear corners. Keep **x=0–150, y=0–290** at master resolution clear for the top-left rank/suit and **x=570–720, y=790–1080** clear for its rotated bottom-right equivalent. Supply an **art-only variant** with both index zones empty; live DOM/SVG indices must remain legible at small sizes and in large-print mode. No embedded marketing or decorative text.
- If supplying traditional faces with indices, supply both traditional and art-only masters. Traditional rank/suit must be legible on a **44 CSS px wide card**; hearts/diamonds remain recognisably red and clubs/spades near-black with shape distinctions. Test at 44, 64, 88 and 104 CSS px widths, light/dark felt and 200% text before acceptance. Simple/high-contrast faces retain the existing fallback regardless of pack.
- Backs: `back-blue.png` and `back-red.png`, same canvas and opaque edge, symmetric 180°, no orientation/revealing markings. Keep an internal **24 px safe inset**. Ship a calm original motif; retain `back-high-contrast.svg` as an accessible alternative. CSS owns the outer card border, radius and shadow.
- Optional table: `felt-green.webp`, seamless 512×512; optional empty background `games-room.webp`, maximum 1920×1080. Do not bake cards, controls or labels into either.
- Browser budget: each face/back ≤80 KB, recommended ≤40 KB; initial 12 courts + two backs ≤700 KB. Retain source masters separately. Place the owner-approved optimised pack at `public/cards/<pack>/`, with a short manifest listing filenames, dimensions, creator, date, licence/rights and any generation provenance.

Owner review should approve the same hand at phone and desktop sizes before replacing the default pack. ZP04 handles full-deck integration and final card ratio/layout/art acceptance. ZP03 supplies the boundary and specifications, without a Solitaire artwork overhaul.

## ZP04A — incremental Heritage processing

1. Drop **art-only** masters in `assets/source/solitaire/heritage/`. Required names are the twelve court names above plus `back-blue` and `back-red`. Use one `.png`, `.webp` or self-contained `.svg` per name. Optional names: `back-<name>`, `felt-<name>`, `games-room` or `background-<name>`. The processor deliberately retains programmatic numbered cards.
2. Run **`npm run assets:solitaire`**. For a correctly proportioned master at another resolution, run `npm run assets:solitaire -- --resize`. Wrong ratios are rejected; nothing is stretched or cropped. The script uses the development dependency Sharp, converts to sRGB WebP and preserves originals. Card SVGs use the specified viewBox and shape-only self-contained content. Textures must be square; backgrounds fit inside 1920×1080.
3. Start `npm run dev -- --host 127.0.0.1 --port 4184 --strictPort`, then open [the artwork studio](http://127.0.0.1:4184/dev/solitaire-artwork/). It polls the manifest every two seconds; changed courts receive a new URL revision. Inspect individual/all courts, numbers, backs, actual pile arrangements, four CSS widths, light/dark surfaces and accessibility variants. Preview preferences and tableau controls are isolated from saved games.

Browser output and `manifest.json` live in `public/cards/heritage/`. The manifest records dimensions, byte sizes, source/output hashes, provenance, missing names and validation errors. Verified unchanged files and manifests are not rewritten; damaged/deleted outputs are repaired. Invalid/missing entries resolve to Classic. Last generated files remain on disk if a later input is invalid, but are excluded from the active preview manifest. Missing files are normal for incremental deliveries; invalid files or budget failures produce a nonzero exit. Add `-- --require-complete` for final completeness validation.

Each face/back/texture must be ≤80,000 bytes; all card/back entries together ≤700,000 bytes; each background ≤250,000 bytes. All entries and total browser bytes are reported. Add `provenance.json` beside the masters with `creator`, `date`, `rights` and `generationNotes` before approval. The generated manifest remains `previewOnly: true`: processing never approves a collection or changes the production deck. Workbox now recognises WebP alongside the existing card formats. Final Heritage selection and its actual offline/readability acceptance belong to ZP04B after owner approval.
