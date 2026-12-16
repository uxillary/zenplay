# Collectible accessories — original artwork handoff

The initial eight accessories work now using **two original SVG backs and six CSS materials**. These are small individual cosmetics, not completed external artwork packs. Provenance is in [provenance.json](provenance.json); owner visual approval remains pending. Classic, Heritage and all pre-existing free choices remain free. Existing approved assets are untouched.

## Exact masters and delivery

Use sRGB, 8-bit PNG (or lossless WebP), no animation, no lettering, logos, watermarks or borrowed art. Preserve the original in `assets/rewards/source/<reward-id>.png`. The semantic ID, not a filename or sheet position, defines ownership. All artwork is presentation-only and must preserve card/tile/puzzle geometry and legibility.

| Category / stable IDs | Master and composition | Delivery / budget |
| --- | --- | --- |
| Ornamental Solitaire backs: `laurel-back`, `compass-back` | **1024×1536**, 2:3 canvas; full card image, ivory outer border 36px, important ornament inside 72px inset. Rounded corners may be transparent; the whole back must remain legible on a forest/blue CSS fallback. Exact 180° rotational symmetry, no top/bottom writing. Laurel: forest `#244B3B`, ivory `#FFF5D9`, brass `#DEC691`, balanced leaf wreath. Wayfarer: blue `#243F58`, same ivory/brass, compass and geometric lattice. No faces, ranks or indices. | **400×600 WebP**, quality86/alpha100, **70,000 bytes** each; `public/rewards/<id>.webp`. Built-in source vectors are **600×900 SVG**, retained unchanged as fallbacks. |
| Solitaire cloths: `twilight-felt`, `wine-velvet` | **1024×1024**, fully opaque, seamless on both axes, no border/vignette/directional light baked in. Twilight base `#284C59`, fine diagonal weave; Claret base `#542D40`, restrained herringbone. Texture variation ≤8% luminance; game adds its own shading. No objects or scenery. | **512×512 WebP**, **80,000 bytes** each. Repeats at 256 CSS px. |
| Mahjong tables: `bamboo-table`, `porcelain-table` | **1024×1024** opaque seamless tile. Bamboo base `#364D32`, fine olive lattice; Porcelain base `#29465E`, subtle diagonal ink-blue weave. Texture variation ≤8% luminance. Keep tile silhouettes/blocked state legible; no tile shapes painted into cloth. | **512×512 WebP**, **80,000 bytes** each. Existing ivory tile faces/labels remain authoritative. |
| Puzzle papers: `botanical-paper`, `blueprint-paper` | **1024×1024** opaque seamless subtle paper grain, no grid/digits/writing, contrast variation ≤3%. Botanical `#F3EFDC`; Architect `#E9F0F4`. Do not bake ink or selection colours into artwork. The CSS themes supply independently tested light/dark paper, ink and selection tokens. | **512×512 WebP**, **35,000 bytes** each. High contrast suppresses cosmetics. Light paper textures are suppressed in dark mode to retain the dark palette. |
| Future Mahjong face pack (not part of these eight rewards) | Individual **500×600 transparent PNG**, matching the **100×120** face-art viewBox exactly, safe48px around edges; original clear traditional family motifs. Stable face keys from `mahjongFaceKey`, one image per key, never alter matching identities. Follow [existing Mahjong face brief](../README.md). | Target **200×240 WebP**, ≤12,000 bytes/face, total ≤600,000 bytes. Future paths `assets/rewards/source/mahjong/<pack-id>/<face-key>.png` → `public/rewards/mahjong/<pack-id>/<face-key>.webp`. Requires explicit new renderer/pack manifest and approval; this milestone does not advertise or import an unimplemented face pack. |
| Future collection promotional previews | Optional **1200×900**, 4:3 RGB, sRGB, render only the approved actual accessory on a neutral background; safe60px, no text or locked/owned labels baked in. Source `assets/rewards/source/previews/<reward-id>.png`. | Target **960×720 WebP**, ≤80,000 bytes; future `public/rewards/previews/<reward-id>.webp`. Current product previews are composed live from the same artwork/material as the game, with accessible HTML names/status, so no separate preview assets are needed or imported. |

Individual exports are required; do not put source masters/sheets into `public/`. Optional external working sheets must be split to these exact masters before import. Colour/legibility, rotational symmetry, seamlessness and provenance need owner review; the CLI validates dimensions, alpha policy, paths and byte limits, not aesthetic approval.

## Incremental imports

Add only supplied items to `manifest.json`, for example:

```json
{"schemaVersion":1,"assets":{"laurel-back":{"source":"source/laurel-back.png","ownerApproved":false,"provenance":{"creator":"ACTUAL creator","origin":"ACTUAL tool/model/commission and reference details","rights":"ACTUAL permission statement","approvedBy":"ACTUAL reviewer","approvedAt":"YYYY-MM-DD"}}}}
```

Replace all placeholders with real facts before setting `ownerApproved:true`. No provenance or approval is inferred. Importing artwork never grants ownership, changes requirements or equips an accessory.

```powershell
npm run assets:rewards -- --check
npm run assets:rewards -- --only=laurel-back
npm run assets:rewards
npm run test:reward-artwork
```

The small CLI reuses Sharp and the Achievement pipeline's hash/path/atomic-write helpers. It updates only approved known IDs, skips verified unchanged output, repairs missing output, preserves source originals/unrelated deliveries, and keeps previous artwork on invalid imports. `--check` writes nothing. Bundled metadata: `src/rewards/artwork.generated.json`. Missing or failed images retain native vector/CSS fallbacks; ownership never depends on asset availability. Review total offline payload before a separately authorised release.
