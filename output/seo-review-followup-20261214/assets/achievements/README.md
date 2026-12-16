# Original achievement emblems — owner generation handoff

The game uses original, accessible vector emblems until approved owner artwork is delivered. No raster placeholders have been commissioned. Achievement IDs/requirements live in `src/progression/catalogue.ts`; artwork references and vector motifs live independently in `src/progression/artwork.ts`.

## Exact individual format

- **Master:** one 1024 × 1024 pixel, 8-bit RGBA PNG per emblem, sRGB, transparent background, no animation. WebP with the same canvas/alpha is also accepted. Keep the untouched original in `assets/achievements/source/<semantic-id>.png`.
- **Composition:** square canvas; front-facing enamel emblem, optically centred around (512, 460), circular rim approximately 740 px in diameter. A restrained ribbon may extend beneath it. Keep at least **64 transparent pixels on every outer edge**, with all shadows contained inside the artwork footprint. No full-canvas paper, felt, frame or background; no clipped ribbon tips.
- **Palette:** matte brass `#B79656`, brass highlight `#DEC691`, deep brass `#7A6036`, warm ivory `#FFF5D9`; choose one enamel family: forest `#234B3B`/`#486E54`, petrol `#284B58`/`#53747D`, or burgundy `#773E36`/`#A76654`. These are art colours; interface themes/contrast remain independent.
- **Style:** original collectible enamel, quiet vintage games-room character, clean silhouette, restrained shallow relief and warm metallic edges. Readable at 48 px. Avoid tiny scenery, faces, brand marks, borrowed trophies, photorealistic clutter, excessive shine, confetti and writing. Achievement names/descriptions are accessible HTML and must **not** be painted into the art. Simple game digits or the specified small Roman mark may be used.
- **Delivery:** the script proportionally exports **512 × 512 transparent WebP**, quality 86/alpha 100, maximum **45,000 bytes each** (about 1.22 MB for all 27). Sources are never edited, stretched or automatically cropped. Over-budget sources fail clearly; no hidden quality reduction.

Base generation prompt, followed by the individual concept below:

> Create one original Classic Premium collectible enamel emblem for a relaxing personal games room. Front-facing, matte brass rim, warm ivory motif, restrained ribbon, one specified enamel colour. Clean memorable silhouette, quiet vintage craft and shallow relief, readable at 48 pixels. Transparent 1024 × 1024 RGBA canvas; optical centre (512,460), main rim about 740 pixels diameter, minimum 64 pixels transparent safety margin on every edge. No environment, background, title, lettering, logos or borrowed intellectual property. Keep all shadows inside the emblem footprint. Individual concept: [CONCEPT].

Generate each item individually unless a coherent sheet is easier. The names below are identification/reference only, not text to paint.

## Semantic IDs and individual concepts

The sheet coordinates are zero-based and are optional. Individual files use the ID exactly.

| ID / filename stem | Name | Individual concept / enamel / small mark | Optional sheet, column, row |
| --- | --- | --- | --- |
| first-finish | A lovely start | One ivory star with a light laurel; forest | A, 0, 0 |
| three-games | Room to explore | A small compass with three points of interest; petrol, III | A, 1, 0 |
| sudoku-solved | Everything in its place | A composed number-grid tile; petrol, I | A, 2, 0 |
| fifteen-three | Finding your rhythm | Ordered sliding tiles, one open space; burgundy, III | A, 3, 0 |
| flags-practice | A world of learning | An inviting globe and fine longitude lines; forest, I | A, 0, 1 |
| daily-first | A place at the table | A little oval games table with one star above; forest, I | A, 1, 1 |
| daily-table-first | A table well spent | Oval table with three small ivory accents; petrol, III | A, 2, 1 |
| daily-table-ten | Time well spent | An established games-table crest with a modest ribbon; burgundy, X | A, 3, 1 |
| solitaire-first | A hand well played | A single ivory playing card with a sculpted spade; forest | A, 0, 2 |
| mahjong-first | A clear table | Two warm ivory Mahjong tiles, simple original strokes; petrol | A, 1, 2 |
| pairs-first | Made for each other | Two matching leaf/heart-shaped tokens; burgundy, I | A, 2, 2 |
| word-search-first | Between the lines | A letter-grid folio with one quiet diagonal highlight; forest | A, 3, 2 |
| fifteen-first | In good order | A tiny ordered sliding board with an open corner; burgundy, I | A, 0, 3 |
| noughts-round | A friendly match | A small nought-and-cross board in balance; petrol, I | A, 1, 3 |
| noughts-computer | Your move, beautifully played | A confident cross with two companion marks; burgundy, II | A, 2, 3 |
| noughts-draw | Honours even | Balanced nought and cross, equal visual weight; forest, equals sign | A, 3, 3 |
| flags-classic | The world in colour | A composed globe with restrained flag-like colour insets; petrol, II | B, 0, 0 |
| flags-reverse | A different perspective | A globe seen through a different compass orientation; burgundy, III | B, 1, 0 |
| all-games | Every room explored | A compass rose with eight welcoming points; forest, VIII | B, 2, 0 |
| four-finishes | A varied collection | Four small ivory facets around a central star; petrol, IV | B, 3, 0 |
| familiar-pleasure | A familiar pleasure | A well-kept card/token with a gently layered ribbon; burgundy, V | B, 0, 1 |
| sudoku-spectrum | A change of pace | Three small number-grid facets, one harmonious emblem; forest, III | B, 1, 1 |
| pairs-collection | Room to remember | Three pairs of simple matching forms; forest, III | B, 2, 1 |
| personal-best-first | Your own best | A graceful upward arrow within a personal crest; burgundy, I | B, 3, 1 |
| personal-best-two | New possibilities | Two balanced upward lines within a crest; petrol, II | B, 0, 2 |
| daily-four-games | Around the Daily Table | Oval table surrounded by four understated game tokens; forest, IV | B, 1, 2 |
| daily-five-dates | Across the editions | Five small page edges beneath an oval-table crest; burgundy, V | B, 2, 2 |

## Optional sprite sheets

Two **4096 × 4096 RGBA PNG** sheets, each a **4 × 4 grid of exactly 1024 px cells**, no gutters, labels, borders or shared background. Place the same individual canvas in each cell using the table above. Sheet B's remaining five cells stay completely transparent. Save originals as `source/sheet-a.png` and `source/sheet-b.png`. Never ask a model to paint ID labels into cells. Check cell alignment visually before approval; the script crops only explicit cells and does not guess or rearrange artwork.

## Incremental import and provenance

Add only supplied items to `manifest.json`. Every approved item needs real provenance. Do not invent a creator, permission or approval. Example structure (replace all placeholders before setting approval true):

```json
{
  "schemaVersion": 1,
  "canvas": 1024,
  "assets": {
    "first-finish": {
      "source": "source/first-finish.png",
      "ownerApproved": false,
      "provenance": {
        "creator": "FILL IN actual owner/artist",
        "origin": "FILL IN creation tool/model or original commission and reference details",
        "rights": "FILL IN actual rights/permission statement",
        "approvedBy": "FILL IN reviewer",
        "approvedAt": "YYYY-MM-DD"
      }
    }
  }
}
```

For a sheet entry use `"source":"source/sheet-a.png", "cell":{"column":0,"row":0}`. Provenance is still recorded per semantic item, even when several share a source. Unapproved items stay pending. Nothing is uploaded or published by the script.

```powershell
npm run assets:achievements -- --check
npm run assets:achievements -- --only=first-finish
npm run assets:achievements
npm run test:achievement-artwork
```

The check is read-only. Processing uses the existing Sharp dependency, source/output hashes and a versioned recipe; unchanged verified outputs are skipped. It updates only selected, valid deliveries and their bundled manifest. Invalid imports keep previous approved deliveries; originals and unrelated emblems stay intact. Missing/broken delivery images fall back to the vector emblem at runtime. Output: `public/achievements/<id>.webp`; manifest: `src/progression/achievement-artwork.generated.json`. Keep originals/provenance under `assets/achievements/`; do not put master sheets into `public/`. Review results, provenance and offline size before any separately authorised release. Future rewards/entitlements remain ZP07D work.
