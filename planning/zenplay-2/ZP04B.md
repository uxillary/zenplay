# ZP04B/ZP04C — Heritage and immersive Solitaire

Implemented locally on 10 December 2026 on the existing branch. **Stop for owner visual acceptance. Classic remains the default. No deployment, publication or merge.**

## Review

- [Play Solitaire](http://127.0.0.1:4184/games/solitaire/): Appearance → Heritage; choose either Heritage back, compare Classic, change surfaces and continue the same hand.
- [Existing Artwork Studio](http://127.0.0.1:4184/dev/solitaire-artwork/): all/individual courts, four widths, real piles, light/dark and accessibility variants; compare each original and inspect excluded alternatives.
- Restart locally: `npm run dev -- --host 127.0.0.1 --port 4184 --strictPort`.
- Originals: `C:\Users\trigg\Documents\GitHub\zenplay\assets\source\solitaire\heritage\`.
- Repeat processing: **`npm run assets:solitaire`**. [Recipe and specification](../../assets/README.md).

## Artwork identification and derivations

Seventeen original 1024×1536 PNGs were inspected; all originals retain their names and byte hashes. Timestamp filenames are mapped explicitly by visible court attributes, suit ornament and the supplied court descriptions. No original was renamed, overwritten or regenerated. The full filenames below share the prefix `ChatGPT Image Dec 9, 2026, `.

| Logical filename | Source suffix | Inset on 720×1080 master |
| --- | --- | --- |
| `king_of_spades.png` | `11_56_51 PM.png` | 0px |
| `queen_of_spades.png` | `11_57_02 PM.png` | 36px |
| `jack_of_spades.png` | `11_57_06 PM.png` | 72px |
| `king_of_hearts.png` | `11_57_09 PM.png` | 24px |
| `queen_of_hearts.png` | `11_57_14 PM.png` | 24px |
| `jack_of_hearts.png` | `11_57_18 PM.png` | 36px |
| `king_of_diamonds.png` | `11_57_20 PM.png` | 24px |
| `queen_of_diamonds.png` | `11_57_23 PM.png` | 12px |
| `jack_of_diamonds.png` | `11_57_26 PM.png` | 0px |
| `jack_of_clubs.png` | `11_57_29 PM.png` | 0px |
| `queen_of_clubs.png` | `11_57_31 PM.png` | 0px |
| `king_of_clubs.png` | `11_57_37 PM.png` | 24px |
| `back-blue.png` | `11_56_48 PM.png` | 0px |
| `back-red.png` | `11_56_42 PM.png` | 0px |

Each derivative proportionally fits the original onto an ivory 720×1080 canvas with the recorded inset. The originals are approximately double-ended, with differing details between halves. An explicit upper-half crop and 180° rotated counterpart creates exact rotational symmetry; the browser copy therefore repeats the supplied upper illustration rather than retaining the differing lower illustration. This is a reversible processing recipe, not newly generated artwork. Owner review should compare these derivatives with the original links in the Studio, including the waist join and any central emblem changes.

Browser delivery is 360×540 sRGB WebP, quality 78, totaling **652,764 bytes / 700,000**. Maximum individual asset: **59,606 / 80,000 bytes**. Normalized masters have zero dark-ink pixels in the required court index zones/back safe inset and zero 180° master pixel difference. Lossy browser encoding need not be pixel-identical under rotation. The manifest records original/output hashes, transforms, dimensions and checks. Unchanged sources are verified and skipped.

**No required assets are missing. Three files are excluded:**

- `ChatGPT Image Dec 9, 2026, 11_57_11 PM.png`: Byte-identical duplicate of 11_57_09 (King of Hearts); preserved.
- `ChatGPT Image Dec 9, 2026, 11_56_59 PM.png`: Alternative sword king with club ermine and diamond ornaments; identity/variant requires owner review. Not used.
- `ChatGPT Image Dec 9, 2026, 11_57_34 PM.png`: Alternative sword king with mixed suit-shaped ermine and floral waist; identity/variant requires owner review. Not used.

Known provenance: owner-supplied original art for ZenPlay; filenames identify ChatGPT Image exports. Creator identity, exact generation date/model and explicit licence terms were not supplied and remain unverified in `provenance.json`. Technical selectability is not final owner visual approval; the manifest retains `owner-visual-acceptance-pending`.

## Experience

The entire Solitaire workspace is felt, including the header and bottom actions. Desktop uses 116px normal / 132px large cards in a composed seven-column area rather than expanding eye movement across the entire monitor. Phones use available width, safe areas and a reachable sticky action strip. Stock/waste/foundations align with the same tableau columns. Adaptive per-pile overlap preserves visible rank/suit strips; long hands and enlarged text can scroll instead of clipping. Landscape uses smaller cards with accessible actions.

The frame deliberately changes from 1:1.4 to **2:3**, matching the artwork and existing 360×540 vectors without stretching. This adds about 7% card height; responsive overlap and viewport checks cover the change. Covered cards show horizontal rank/suit indices; exposed cards retain the familiar corner layout. High contrast keeps independent vector symbols, and large print/simplified choices remain available. Pickup depth, quick placement/deal timing and reduced-motion behavior remain independent of the engine.

Appearance offers Classic/Heritage court-and-number comparisons, a live hand, five available back thumbnails, surface swatches and compact readability choices. New collection/back settings extend the existing preference parser; old preferences load as Classic without changing the saved hand, draw mode, history or statistics. The shared engines, other games, accounts/payments and SEO content boundaries are unchanged.

## Verification and release gates

See [checks.json](evidence/zp04b/checks.json). Repeat with `npm run test:heritage`, `npm run test:solitaire-artwork`, `npm test`, `npm run lint`, `npm run build`, `npm run verify:seo` and `npm run test:seo-browser`. Four representative browser captures are retained; source contact sheets are inspection aids. Existing shared browser tooling uses disposable Edge profiles.

239 unit regressions and six processor checks pass. Targeted browser coverage includes collection switching without state/session changes, persistence, Heritage back selection, actual offline artwork reloads, tap/touch/mouse drag and cancellation, exposed overlap selection, Undo/Hint, long stacks, safe auto-finish, 320–1440px layouts, landscape, 125/200/400% CSS text reflow, modal isolation/focus and vector fallbacks. The production Studio route returns 404 and its module is absent from production assets. Workbox precaches all fourteen Heritage images and the manifest. All-game saves/offline/update checks pass. Browser emulation is not physical-device acceptance.

The reported homepage yellow heading outline did not reproduce after pointer navigation in the cheap Edge check; it remained visible after keyboard navigation. That genuine keyboard indicator is preserved. The roadmap records the owner-recording follow-up and specific Mahjong/Word Search/Noughts & Crosses/Flags/dark-theme requirements for ZP05/ZP06; those games were not redesigned here.

**Open gates:** owner visual acceptance (including source mapping, geometric derivations, waist joins, legibility and atmosphere), physical iOS/Android/older-player and assistive-technology comfort, real browser zoom, provenance confirmation, production indexing/privacy and stable-origin two-release PWA acceptance. No default-deck replacement, deployment, publication or merge.
