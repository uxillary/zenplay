# Solitaire regression checks — repaired harness, preserved design

14 December 2026. The owner authorised fixing the drag/page-transition regression failures while preserving the approved card design, keeping live checkout disabled and adding no paid services.

**Both relevant browser suites now pass.** Only the Solitaire acceptance scripts and documentation changed. The game engine, card renderer, artwork, appearance controls and Solitaire/shared card CSS were left unchanged. Numerical composition checks were retained, including vertical indices, twelve Classic courts, Heritage independence, seven-column fit, card aspect ratio, minimum mobile widths and exact modal geometry. This technical result does not replace outstanding owner/physical-device acceptance or authorise deployment.

## What changed

The previous failures were intermittent: a focused reproduction and an instrumented full run passed before the fix. Instrumentation then exposed a concrete timing error: a card was measured while its entrance animation still scaled its bounding box (`47.046844px` before the menu versus `47.109375px` afterwards). Arbitrary pauses were not a reliable readiness condition. The earlier empty-page failure occurred during a development-server run, where hot reload could also replace the document during a gesture or dialog check; its original reload initiator was not captured, so no definitive claim about that trigger is made.

The design harness now waits for loaded fonts and actual finite card animations to finish, then two layout frames, before measuring or dragging. Infinite hint/ambient animations are not awaited. It asserts that the drag start really hits the exposed source card. Modal assertions wait for an actual open dialog; they do not reopen a lost dialog or relax width/composition checks.

Both development acceptance servers have file watching/hot reload disabled and dependency scanning scoped to the application entry. This keeps incidental development refreshes out of a fixed-build acceptance run. Browser shutdown is awaited. Failure reports retain document navigation/reload and pointer-hit diagnostics. A screenshot allowlist limits this delivery to four final captures, and the Heritage runner accepts a fresh evidence directory rather than overwriting historical evidence.

## Verification

| Check | Result |
| --- | --- |
| Permanent `test:solitaire-design` | **8 checks passed**: six viewport groups from 320 to 1280px, default composition, all courts/styles, touch/mouse drag, undo/cancel, identical drag previews and preference-only Simplified recovery. [Results](evidence/solitaire-regression-20261214/verified/results.json). |
| Existing `test:solitaire` / Heritage acceptance | **Passed** against the production build, including actual offline artwork reload, stock/deal/save restoration, touch/mouse drag, cancellation, appearance persistence, zoom/reflow and engine-safe auto-finish. [Checks](evidence/solitaire-regression-20261214/heritage/checks.json). |
| Application/function unit suite | **372 passed**, zero failures. |
| Artwork suite | **6 passed**, zero failures. |
| Production build / SEO | **Passed**, including final HTML precache revisions, PWA identity and existing lazy assets. No public deployment. |
| Changed-script lint / whitespace | **Passed**. |
| Hosted live-payment safeguards | **5 checks passed**, checkout HTTP 503 for both test users, all database live controls/offer qualifications OFF, empty live ownership, zero live payment rows, invalid signature rejected, public checkout unavailable and analytics absent. [Read-only report](evidence/solitaire-regression-20261214/hosted.json). No Stripe session was created. |

The failed attempts remain preserved in the prior star milestone. This milestone also keeps the unmodified baseline/diagnostic run and the animation-timing failure, followed by the passing run in `verified/`. Nothing was deleted to make the checks pass. [Machine-readable summary and source fingerprints](evidence/solitaire-regression-20261214/verification.json).

## Actual browser captures

Inspected the [Classic courts at 390px](evidence/solitaire-regression-20261214/verified/courts-classic-classic-390.png) and [native touch drag](evidence/solitaire-regression-20261214/verified/drag-390.png). The [fresh Simplified default](evidence/solitaire-regression-20261214/verified/fresh-default-390.png) and [320px appearance dialog](evidence/solitaire-regression-20261214/verified/recommended-appearance-320.png) are retained alongside them. The approved vertical indices, court framing, long-stack exposure and independent appearance options remain intact.

Physical Android/iPhone/installed-PWA comfort, actual assistive technology and owner visual/release approval remain separate. No commit, push, public deployment, production migration, live payment activation or paid service was performed.
