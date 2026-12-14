# Profile and payment-policy release review

**Subsequent owner approval and public rollout complete:** the owner accepted this
review and explicitly requested publication for phone testing. [Public links,
completed verification and remaining phone acceptance](PROFILE-POLICY-PUBLISHED-20261214.md).
Use the HTTPS site now; the local preview below is historical and has been stopped.
The client purchase lock and all server payment switches remain OFF for sales.

14 December 2026. Prepared for owner review and phone layout testing. **Real
payments remain OFF.** No public deployment, backend deployment, migration,
provider purchase/refund, email, commit or push was performed in this stage.

## Open the candidate

- PC: [Profile](http://127.0.0.1:5173/profile/) · [Payment policy](http://127.0.0.1:5173/profile-stars/terms/).
- Phone on the same home Wi-Fi as this PC: [Profile](http://192.168.1.196:5173/profile/)
  · [Payment policy](http://192.168.1.196:5173/profile-stars/terms/).
- Keep this PC awake while reviewing. The static review server is running; its
  address returned HTTP 200 over the PC's LAN interface. Actual phone connectivity
  and touch acceptance remain for the owner to confirm. No firewall rule was changed.

This LAN preview is for **signed-out visual, gallery, local-name and policy-download
review**. Installed-PWA and authenticated phone commerce reads require a subsequent
approved HTTPS release: a LAN HTTP address is not the supported secure installation
origin, and the existing commerce readers do not allow arbitrary LAN origins.
Real account/live-read behaviour was checked on the supported PC loopback origin.
The preview server serves only the built public files and contains no seeded
account or private API key. The visible browser is left signed out on the exact
IPv4 loopback candidate.

If restarting is needed, run from this repository in PowerShell:

```powershell
node .\scripts\preview-profile-policy-release.mjs
```

Do not start a second copy while port 5173 is already serving this candidate.
The review server PID/address and candidate digest are in `preview.json` below.

## Five-minute phone review

1. Scroll Profile in portrait and landscape. Check the jewel, labels, name card
   and account panel for readable text, comfortable taps and sideways scrolling.
   Try a local name and return to the collection; it stays on that device.
2. Expand **See all 20 stars**, preview a few forms and return to your collection.
   Confirm that preview and ownership are distinct, and that later forms clearly
   show the cumulative price, including Celestial at £200. Previewing grants nothing.
3. Follow **Purchase, refund & support policy**. Confirm £2 each, 1–25 stars,
   £2–£50 per order, no subscription, UK adult-payer restriction, 14-day full refund,
   partial-refund effects and your seller/contact details. Tap **Save complete
   purchase terms** and check the saved file opens/readably wraps on the phone.
4. Follow Privacy and Back to Profile/Back to Games. Confirm the free games remain
   accessible and the navigation feels comfortable. No payment, card entry,
   account connection or public-sharing action is needed for this review.

Record only actual observations:

| Owner/device check | Result |
| --- | --- |
| Phone model/browser and portrait/landscape | Pending owner |
| Text/tap comfort and no horizontal overflow | Pending owner |
| Preview vs ownership and cumulative price understood | Pending owner |
| Policy clarity, contacts and saved terms open correctly | Pending owner |
| Overall visual acceptance | Pending owner |

## Frozen release scope

The candidate is based on the **current** public deployment
`70859f5b-363a-4ac2-8fd3-0855d6f29e10`, clean Git deployment of
`f29dc045d8147109c106379c913aa8544410c78b`. This supersedes using the older policy
or account-sync recovery snapshots as a publication baseline. Production access
was refreshed using the existing Wrangler login; no replacement service was created.

The isolated candidate includes the private Profile composition, current star
collection/lookbook/display choices, Home signature integration and matching v2
policy. It preserves deployed account sync/privacy wording, public indexing,
analytics-off settings and game code. The newer unrelated public-showcase hub,
showcase routes/backend/migration, Settings redesign and other local work are
excluded. The workspace copies of those drafts remain untouched.

Build-only flags select live **reads** with an additional review lock:

```text
VITE_ACCOUNT_SYNC_ENABLED=true
VITE_PROFILE_STARS_MODE=live
VITE_PROFILE_REVIEW_ONLY=true
```

The hook's review lock both returns checkout availability false and exits before
calling a checkout API. The code change is part of this candidate's source delta;
the flag alone is not a substitute for it. Server environment/database controls,
live qualification and provider activation remain independently OFF. Test checkout,
simulation and public-sharing flags are absent. Existing live ownership can be read;
test purchases/confirmations do not appear in the live customer view.

Candidate SHA-256:
`62de69558bf6be8fb630e291a871783f77ca94987101c567dfdf1053c1cca3ab`.
[Manifest](evidence/profile-policy-review-20261214/candidate.json) records the stage,
source/artifact hashes and build environment. The isolated stage is ignored local
review material, not a Git branch or published release.

## Verification

- 392 candidate application/function tests passed. The review lock was then
  typechecked/rebuilt and exercised through the exact final production artifacts.
  Final TypeScript, SSR/build, SEO/precache and scoped tooling lint passed.
- Six browser scenario groups passed against those artifacts, with reflow at
  320/390/768/1440px and **two** inspected phone captures. An existing disposable
  account signed in on loopback; live ownership was zero, test confirmations were
  absent, purchasing was disabled and the established sync controls remained.
- The policy's actual complete-terms download matched the displayed frozen v2
  contract exactly. The built service worker reopened Solitaire offline on loopback.
- All eight permanent Solitaire design regressions passed against the isolated
  candidate's source. No additional game captures or game/card edits were made.
- Zero checkout requests. Hosted payment/event totals stayed **18/47** and every
  live/test checkout, readiness and qualification control stayed OFF.
- The first focused browser attempt used a problematic localhost resolution;
  explicit IPv4 loopback resolved it. The next attempt exposed a test-selector
  error: the cumulative £200 price belongs to the gallery label, not the short
  jewel description. The corrected runner passed without product changes.

Evidence is new in [profile-policy-review-20261214](evidence/profile-policy-review-20261214/):
`unit.log`, `typecheck.log`, `build.log`, `seo.log`, `browser.json`, `solitaire.log`,
the actual downloaded terms and representative screenshots. Previous evidence is
preserved. These are PC browser viewport checks, not claimed physical-phone results.
The already accepted £10 hosted purchase/refund qualification was not repeated.

## Publication remains separate

Review this candidate before public publication. The roadmap's G11/G12 acceptance
and explicit release approval are still open. A later approved publication should
verify that production still matches the recorded baseline, preserve its current
sync/indexing/privacy settings, publish only these frozen artifacts and retain the
review lock. Capture its exact deployed source delta for recovery. Do not publish
the dirty working checkout or infer approval for unrelated sharing or migrations.
If production or the accepted visual scope changes, prepare a revised candidate
before asking for its publication approval.

Public HTTPS publication would enable the actual phone account, install/update and
offline acceptance checks; it would still **not** approve real-money checkout.
Live Product/Price, webhook subscription, readiness/qualification and final payment
activation remain separate decisions. No further provider test purchase is needed.

![Profile at phone width](evidence/profile-policy-review-20261214/profile-phone.png)

![Policy at phone width](evidence/profile-policy-review-20261214/policy-phone.png)
