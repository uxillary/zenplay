# Asset requirements

**ZP03 handoff:** use the [current asset conventions and exact ZP04 Solitaire artwork specifications](../../assets/README.md). The following is the preserved ZP01 research brief.

Preserve existing sources. Do not replace assets before selecting a direction and approving a representative mobile/desktop set.

| Priority / owner | Asset family | Required output and acceptance | Reuse / dependency |
| --- | --- | --- | --- |
| P1 · ZP02 art | Brand foundation | Wordmark, small mark, palette, locally hosted licensed font choices, eight catalogue illustrations, app/maskable/social variants. Recognisable at 16/32/64px and actual OS masks. | Keep existing icon source sheets and issued manifest IDs. Current icons are roughly 405px masters; 512px exports are upscales. |
| P1 · ZP02/ZP04 | Card system | Complete 52-card deck specification, phone/large-print faces, four suit vectors, empty slots, three coherent backs. Inspect A/10/J/Q/K, overlapping corners, colour vision and high contrast. | Existing pip vectors and 12 English-pattern court SVGs; no need to repaint all cards. |
| P1 · ZP02/ZP05 | Mahjong | Readable character/bamboo/circle/honour/flower/season set, consistent depth/layer shadows, free/blocked/selected/hint states; magnified detail. | Existing vectors/data, tile identity and saved layout geometry. Phone scale decision precedes final exports. |
| P2 · ZP05 | Other game objects | Pairs themed face sets and backs, Fifteen material refinements, Noughts/Crosses mark states, word-search highlight treatments and edited theme art. | Reuse strong existing wooden Fifteen treatment; do not decorate letter cells. |
| P2 · ZP07 | Keepsakes and daily content | Small original emblem family, earned/unearned states, completion illustration, reproducible versioned daily deal/puzzle records. Explain why each reward was earned. | Local statistics can seed truthful accomplishments; never invent historical completed challenges. |
| P2 · ZP08 audio | Sound family | Soft card pickup/place/deal, match, tile slide, number entry, gentle invalid-action cue and finish; 2–3 variants where repetition is tiring. Optional ambient loop only after preference review. | No audio dependency or service required. Never autoplay; respect mute/background suspension. |
| P3 · ZP11 | Optional cosmetic collection | One complete previewable deck/table/keepsake bundle, with high-contrast/reduced-motion equivalents. | Paid provenance and entitlement design must not affect free accessibility or game rewards. |

## Generated artwork and sprite sheets

Image generation could efficiently explore coherent tabletop textures, landscape backdrops, Pairs themes, deck-back motifs and reward illustrations after art direction approval. Generate text-free art; add real labels in HTML. Do not generate official flags, readable card indices, Sudoku grids or essential suit geometry. These need deterministic vectors and content review.

Use a reference sheet for palette, materials, camera and light before producing a family. For finite raster animation, specify frame dimensions, state order, transparent padding, frame rate and a static reduced-motion substitute. A small atlas is appropriate for a restrained reward reveal; it is unnecessary for ordinary card motion that CSS transforms can express more sharply and cheaply. No character pet, skeletal animation system or 3D engine is required.

## Production handoff and budgets

Keep editable masters, source/generation brief, rights, tool/date, crop/export script and named outputs together. Retain attribution and record human corrections. SVG is preferred for cards/suits/tiles; use compressed WebP/AVIF plus suitable fallback for atmospheric imagery where useful. Serve responsive image sizes and keep installation-size artwork out of ordinary play downloads.

Proposed incremental budgets: one active atmospheric image under 200KB compressed on phones; a first sound family under 300KB compressed, loaded only after opt-in; no multi-megabyte sprite sheet in the core precache. These are starting constraints to validate on low-end devices, not measured final assets. The existing 6.78MiB precache is the baseline to protect and review.

## Provenance

Existing English-pattern courts are Dmitry Fomin's CC0 work; preserve [the repository record](../../context/M19B_TRADITIONAL_CARDS.md). Existing flag mappings and Syria/Kyrgyzstan replacements have separate provenance in `public/flags/ATTRIBUTION.txt`; retain the Afghanistan owner decision. Existing icon source sheets are preserved as supplied/generated project artwork; their provenance and tiny stylised lettering need owner acceptance before broader commercial reuse.

The studies reuse those CC0 courts and contain new code-native illustration/CSS shapes. No competitor assets, new generated bitmap pack, commissioned sound or external font service was added in ZP01.
