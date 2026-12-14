# Profile and policy published for phone acceptance

**Activation follow-up:** the owner subsequently accepted the phone review and approved £2 profile-star live checkout. [Current activation release](STAR-LIVE-ACTIVATION-20261214.md), published and opened on 14 December at 18:45 UTC, supersedes the earlier review-lock state. No real purchase was made.

**Update, 14 December:** the owner reported “all looks good on my phone” and requested final activation checks, keeping real payments off until approval. The phone review below is accepted within that scope; device/browser details were not supplied. [Final activation preparation and current production baseline](STAR-ACTIVATION-CHECKS-20261214.md) supersede the pending-phone status and older deployment baseline in this historical publication report. Commercial activation is still unapproved.

14 December 2026. The owner accepted the local review and explicitly authorised
publication of the Profile/policy candidate for proper phone testing, keeping real
payments OFF. That scoped publication is complete; physical-device acceptance and
commercial activation are still pending.

## Use the public links

- [Profile](https://playadfree.games/profile/)
- [Payment, refund and support policy](https://playadfree.games/profile-stars/terms/)
- [Privacy](https://playadfree.games/privacy/)

These HTTPS pages work without the PC/LAN preview. The superseded local server and
local browser tab were closed; the public Profile is left open in the visible browser.

For an existing installed/browser copy showing the old Profile, return to the games
screen and choose **Update now** when prompted, away from an active game. The
existing-user update prompt and the resulting new Profile were observed through
the actual public browser. The app does not force-refresh a game in progress.

## Short phone check

1. Open Profile in portrait/landscape, try a local name, and preview several forms
   under **See all 20 stars**. Check text, tap comfort, scrolling and the distinction
   between a preview and verified ownership. Purchases remain unavailable.
2. Sign in normally if you want to check account access and the existing sync
   status. Connecting local progress is optional. The customer view uses live reads;
   earlier TEST purchases/confirmations must not appear as owned live items.
3. Open the payment policy and save the complete terms. Check that the file opens
   on the phone, with £2 per star, £2–£50 orders and the accepted refund/contact details.
4. Once the app reports it is ready for offline use, reopen a free game offline,
   then reconnect. Check the installed app/update flow on the actual phone if used.

Phone model/browser, actual touch/zoom/install experience and final owner acceptance
remain to be recorded from the owner's session. No real or additional test purchase
is required for these checks.

## Exact release

- Deployment: `dc0cebe9-c2da-4dba-bcfe-261b3c577413`.
- Previous deployment/rollback target: `70859f5b-363a-4ac2-8fd3-0855d6f29e10`.
- Approved candidate: `62de69558bf6be8fb630e291a871783f77ca94987101c567dfdf1053c1cca3ab`.
- Base source: `f29dc045d8147109c106379c913aa8544410c78b`, plus the frozen 99-file source
  delta; uploaded exactly the 408 reviewed artifacts without rebuilding.
- Production still matched the recorded baseline before publication. Only the
  browser flags `VITE_PROFILE_STARS_MODE=live` and `VITE_PROFILE_REVIEW_ONLY=true`
  were added; existing sync, other variables and preview configuration were preserved.
  The source guard independently disables checkout availability and exits before
  checkout API calls. `live` here selects verified live ownership reads, not sales.
- No Supabase migration/function deployment, payment secret/control change,
  provider session/charge/refund, customer email, Git commit or push occurred here.
  Unrelated local public-showcase, Settings and other drafts were not published.

## Verification and preserved boundaries

Six public phone-width browser scenario groups passed at four viewport widths,
including real disposable-account sign-in/live reads, no test-history leakage,
disabled Buy controls, exact complete-terms download, sync privacy wording and
actual public service-worker offline reopening. No checkout request was made.
Two actual public phone-width captures were retained; no extra captures were made
on the corrected acceptance rerun.

The initial combined browser run incorrectly expected a newly installed worker to
control the initial document. ZenPlay intentionally uses `clientsClaim:false`.
Waiting for activation and then navigating into the controlled document passed;
a separate public-origin offline check also passed. The failed attempt is preserved
and no application change was made for this harness correction.

Six public page/worker artifacts match the approved hashes (HTML comparison removes
only the CDN's existing inert discovery metadata where applicable). Policy/privacy
remain exact/no-transform. Public indexing retains 21 sitemap URLs; private routes
and Pages aliases remain noindex. Analytics stay off. The accepted 392 candidate
unit tests and all eight permanent Solitaire design checks are reused, without
repeating unrelated tests after uploading byte-identical artifacts.

Both disposable accounts still receive HTTP 503 for live checkout. Live ownership
is empty, invalid live webhook input returns 400, every database checkout/readiness
flag and live offer qualification remains OFF. Financial totals stayed **18 payments /
47 events**, with **zero live payments**. Existing test/provider qualification was
not repeated or treated as activation approval. Public sharing remains disabled.

## Recovery and backup maintenance

The exact deployed delta is preserved separately in
`scripts/backup/recovery/deployed-profile-policy-20261214.json`, including source,
artifact hashes and the review-lock build environment. Earlier recovery snapshots
are retained. Restore the recorded base commit plus this delta, not the dirty
workspace, when reconstructing this release.

Pre-release encrypted PC/E: backup succeeded. The post-release backup initially
failed because the old fingerprint query used more than PostgreSQL's 100 allowed
function arguments when the table inventory exceeded 50. The local backup/restore
fingerprint generator now aggregates name/facts rows instead. A disposable loopback
PostgreSQL regression passed with 51 synthetic tables, byte-identical legacy
two-table JSON and an empty inventory. Row counts/digests and backup format remain
compatible. This repair changes no production data or published app artifact.

The completed-state backup **`zenplay-20261214T171446634Z-f11f49f5`** is encrypted,
with both PC/E: copies verified and seven external copies retained. The existing
restore rehearsal was not repeated; the compatibility regression and normal
encrypted-bundle verification are the new evidence. Scoped tooling/backup lint passed.

[Publication and acceptance evidence](evidence/profile-policy-published-20261214/)
contains the preflight, settings/deployment records, public artifact verification,
browser checks/downloads, first failed attempt, public offline result, disabled
payment acceptance, backup reports/query-fix regression and final `verification.json`.

If rollback is necessary, keep real payments OFF and restore the recorded prior
Pages deployment while preserving the current server/financial facts. Do not drop
migrations, alter signed confirmations or reactivate any provider object to undo
this frontend release. Live payment activation requires separate explicit approval.

![Published Profile at phone width](evidence/profile-policy-published-20261214/profile-phone.png)

![Published policy at phone width](evidence/profile-policy-published-20261214/policy-phone.png)
