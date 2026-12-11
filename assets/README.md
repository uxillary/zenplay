# Original game media

**ZP08A audio:** [exact event IDs, retained WAV masters, delivery/optimisation/provenance and offline workflow](AUDIO.md). The owner-approved ZP08A effects are retained. Consolidated ZP08B adds optional original ambient loops and illustrated controls; see AUDIO.md for exact source/export/cache and future-delivery specifications.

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

## ZP05A Mahjong — exact original tile artwork handoff

The current **Classic ivory / Clear ivory** packs use the existing original inline SVG renderer, with CSS materials; no downloaded or generated bitmap pack was introduced. UI-only descriptors live in `src/games/mahjong/ui/tilePack.ts`; `MahjongTileFace` resolves semantic faces independently of matching keys. Clear ivory strengthens the same symbols/edges. Global high contrast and Simple Mode take precedence over cosmetic selection. Surface/pack choices use `zenplay-mahjong-appearance`; tile labels retain the existing game-save field.

Supply **42 unique face illustrations**, not 144 duplicated tiles:

- `characters-1` through `characters-9`, `bamboo-1` through `bamboo-9`, `dots-1` through `dots-9` (27).
- `winds-east`, `winds-south`, `winds-west`, `winds-north` (4).
- `dragons-red`, `dragons-green`, `dragons-white` (3).
- `flowers-plum`, `flowers-orchid`, `flowers-chrysanthemum`, `flowers-bamboo` (4).
- `seasons-spring`, `seasons-summer`, `seasons-autumn`, `seasons-winter` (4).

**Canvas:** self-contained SVG `viewBox="0 0 100 120"`, or transparent **400×480px PNG** masters, sRGB. Deliver art only, upright, with an **8-unit / 32px safe inset on every edge**. CSS owns the warm ivory face, bevel, radius, base, thickness, shadows and state outlines; do not bake those into art. No outer margins beyond the safe inset, titles, English labels, controls, external fonts, links or scripts. Convert Chinese glyphs to paths in final original SVGs so installed fonts cannot change recognition. Live captions and accessible names remain DOM content. Keep bamboo counts, circle pips, Chinese numerals/萬, winds and red/green/white dragons unambiguous. Keep flowers/seasons distinct even though their existing family matching rule remains shared. Do not change IDs or matching keys to fit artwork.

**Browser delivery:** consistently `.svg` (preferred for symbols) or transparent `.webp`, maximum **20,000 bytes/face**, **700,000 bytes total**. Optimise from the retained masters; never stretch a wrong ratio. Current enlarged faces start at **52×68 CSS px**, scale proportionally, and the art is contained inside that frame. Review at **20, 32, 52 and 64 CSS px tile widths**, enlarged text, light/dark jade, indigo and linen, high contrast and forced colours. The 20px overview is for orientation, with Enlarge and Large free tiles providing readable interaction. Review suit recognition and exposed hit areas on real phones before accepting a pack.

Keep originals plus a provenance manifest under `assets/source/mahjong/<pack>/`; browser copies under `public/mahjong/<pack>/`. Manifest fields: stable face ID, filename, dimensions/viewBox, bytes, source/output hash, creator, date, rights/licence, generation tool/model/notes where relevant, and review status. Unknown provenance remains explicitly unknown. Add a descriptor/face resolver behind `MahjongTileFace`, retaining the inline SVG fallback for missing/unapproved art and the independent contrast treatment; do not put asset paths into engine state. Add every approved file to the existing Workbox precache and verify actual offline reload before activation. No artwork importer/studio is required in this milestone. Optional surfaces follow the existing 512×512 / 80KB seamless texture specification above.

## ZP04 owner artwork brief — exact handoff

**Recommended first delivery:** 12 original double-ended court faces and 2 backs. The existing vector system supplies A–10, so the owner need not generate 52 faces. Optional full deck: exactly 52 faces, one per rank/suit. No jokers. Do not replace existing files until owner acceptance.

- Master art: **720×1080 px**, portrait **2:3**, sRGB, PNG (opaque ivory face; no outer shadow or external margin). Vector equivalent: SVG `viewBox="0 0 360 540"`, self-contained, no scripts/fonts/external URLs. ZP04B/C evaluates and adopts a matching 2:3 CSS frame, replacing ZP04A's 1:1.4 frame so supplied illustrations are not stretched.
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

Each face/back/texture must be ≤80,000 bytes; all card/back entries together ≤700,000 bytes; each background ≤250,000 bytes. All entries and total browser bytes are reported. Record known provenance beside the masters with `creator`, `date`, `rights` and `generationNotes`; retain unknown values instead of inferring them. Workbox recognises WebP alongside the existing card formats.

## ZP04B/C — supplied originals and repeatable derivations

The owner supplied seventeen timestamp-named 1024×1536 PNGs. **Do not rename or edit those originals.** `assets/source/solitaire/heritage/imports.json` explicitly maps fourteen logical filenames to their sources and records the duplicate/two unused king alternatives. [Mapping, known issues and acceptance](../planning/zenplay-2/ZP04B.md).

`npm run assets:solitaire` now applies those recorded transforms without extra flags. Each mapped card uses `fit: "contain"` into a 720×1080 master canvas with its documented `inset`. An optional `crop` is an explicit `{left,top,width,height}` rectangle in original pixels. `doubleEndedFrom: "top"` derives the lower half by a 180° rotation of the upper half; this corrects the generated originals' approximate symmetry without redrawing art or modifying originals. The Studio links every processed image to its original for comparison. Set a different recipe only after inspecting the actual source.

Browser copies use **360×540 WebP, quality 78**: sufficient for 116px normal / 132px large desktop cards at 2× display density, with the full-resolution sources retained. The current fourteen-file pack is **652,764 bytes**. Each normalized master passes the two specified index zones or the back's 24px safe inset, and has exact 180° master symmetry. No source crop beyond the recorded half derivation was needed for this delivery.

The command updates the public manifest and a minimal importable descriptor at `src/games/solitaire/ui/heritage.generated.json`. Missing/invalid entries keep a pack in development; selectable Heritage requires all fourteen reviewed mappings and passing budgets. Here `reviewed` means identification/processing checks, **not final owner visual approval**. `reviewStatus` remains `owner-visual-acceptance-pending`. Selection is optional and Classic remains the default. Existing preferences/saves are preserved. Processing unchanged sources verifies and skips their outputs.
