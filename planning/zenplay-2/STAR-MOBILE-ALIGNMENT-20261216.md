# Mobile star alignment

16 December 2026. Fixed the reported mobile star-page alignment without changing artwork, ownership or checkout behavior. These changes are local; no production publication or payment configuration change was performed.

- The display's implicit grid column was wider than its padded phone frame. The portrait sat **6.6px right of centre at 390px** and **4px right at 320px**, and the caption could clip. A bounded grid column, responsive padding and square, contained portrait now centre both circle and artwork; captions wrap within the frame.
- Current/next transformation portraits were centred against differently sized text blocks, leaving their circle centres **11px apart vertically at 390px**. A shared portrait row now aligns the circles and progress indicator independently of caption height.
- Existing identity portraits, gallery inspector, artwork proportions, prices and purchase controls are retained. The separate concise Profile studies remain separate.

## Verification

The focused browser check passes nine guest/owned/inspector states at 320, 390, 768 and 1280px: no horizontal overflow, square artwork, centred portraits, unclipped captions and aligned transformation circles. Ownership is simulated in a disposable local fixture; no hosted accounts or payments are changed. [Measurements](evidence/star-mobile-alignment-20261216/after.json), [original measurements](evidence/star-mobile-alignment-20261216/before.json).

Production build/typecheck, focused lint, 60-document SEO and all **eight permanent Solitaire design checks** pass. Two final screenshots were inspected. Historical captures remain intact. Broader purchase/refund tests were not repeated for this CSS correction; physical-phone acceptance and publication remain separate.

The browser runner initially hit Edge startup timeouts. Its default behavior is preserved; an opt-in `ZENPLAY_TEST_DISABLE_GPU=1` test flag and cleanup on initialization failure allowed these isolated checks to finish.

```powershell
$env:ZENPLAY_TEST_DISABLE_GPU='1'
node --experimental-strip-types scripts/verify-star-mobile-alignment.mjs
```

![Centred mobile star display](evidence/star-mobile-alignment-20261216/after-390.png)

![Aligned current and next star circles](evidence/star-mobile-alignment-20261216/after-journey-390.png)
