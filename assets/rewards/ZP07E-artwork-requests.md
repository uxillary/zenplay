# ZP07E — three high-impact owner artwork requests

Reuse the current vectors and live game/material previews until approved originals arrive. These three existing artwork slots have the widest visual reach; no new asset system or completed pack is implied.

| Priority / exact source filename | Generation specification | Appears in / delivery |
| --- | --- | --- |
| 1 · `assets/achievements/source/first-finish.png` | **1024×1024**, sRGB 8-bit RGBA, transparent. Original matte-brass enamel medal; one clear ivory star and restrained laurel, forest enamel `#234B3B`, brass `#B79656`/`#DEC691`, ivory `#FFF5D9`. Front-facing, circular rim about740px, optical centre(512,460), safe64px on every edge, contained ribbon/shadow. No text/logos, readable at48px. | Home, Cabinet and unlock feedback. `public/achievements/first-finish.webp`, **512×512**, ≤45,000 bytes. |
| 2 · `assets/achievements/source/daily-table-first.png` | Same **1024×1024 RGBA** canvas, palette/safety/centering and quiet enamel craft. An oval games table with **three** simple ivory accents, petrol enamel `#284B58`; a restrained ribbon. No lettering, busy scenery or trophy clichés. Match the first medal’s rim and light direction. | Completed Daily Table, Cabinet and Journal. `public/achievements/daily-table-first.webp`, **512×512**, ≤45,000 bytes. |
| 3 · `assets/rewards/source/laurel-back.png` | **1024×1536**, sRGB 8-bit PNG, 2:3 full-card back. Forest `#244B3B`, ivory `#FFF5D9`, brass `#DEC691`; original paired laurel ornament and subtle woven geometry. **Exact 180° rotational symmetry**, ivory border36px, important ornament inside72px inset. Rounded corners may be transparent. No lettering, ranks, logos or photographic background. | Actual Solitaire cards, Home and Collections previews. `public/rewards/laurel-back.webp`, **400×600**, ≤70,000 bytes. Existing SVG remains the fallback. |

Supply the untouched original and real creator/tool/reference/rights details. Owner approval must be explicit in the corresponding manifest (`assets/achievements/manifest.json` or `assets/rewards/manifest.json`); never invent provenance. Import one item at a time:

```powershell
npm run assets:achievements -- --check
npm run assets:achievements -- --only=first-finish
npm run assets:achievements -- --only=daily-table-first
npm run assets:rewards -- --check
npm run assets:rewards -- --only=laurel-back
```

Full production conventions: [emblems](../achievements/README.md) and [accessories](README.md). Review the actual 48px preview, high-contrast fallback and offline payload before release. No new raster art was generated for E.
