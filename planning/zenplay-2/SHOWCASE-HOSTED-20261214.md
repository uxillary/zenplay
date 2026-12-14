# Collection hub and public showcase rollout

The owner approved the rendered profile and explicitly requested hosted rollout on 14 December 2026. The collection hub, refreshed utility screens and **opt-in public showcases are live** at https://playadfree.games/profile/.

Existing accounts remain private. A confirmed account chooses an independent public nickname, categories and unchecked publication consent. Anyone with its opaque link can view the selected verified live collection without signing in. Make private withdraws future reads. Email, account IDs, receipts, spending, exact star quantities, saves and settings are excluded. There is no directory; public showcases remain noindex. Account deletion removes the active showcase. Already-kept copies cannot be recalled.

## Published release

- Pages deployment: `7fea5103-8068-43e5-aa1b-0425d7832326`, published 14 December 2026 at 17:23 UTC. Prior deployment: `dc0cebe9-c2da-4dba-bcfe-261b3c577413`.
- Exact candidate SHA-256: `3482b8381efe5cb0c143e77e9b8ea920b66dcba5d370c74a4f985a90bc7ee8ab`.
- Built in an isolated source directory from deployed base `f29dc045d8147109c106379c913aa8544410c78b` plus the previous release's verified recovery delta and this approved profile/menu/privacy work. Concurrent star-commerce working-tree changes were excluded. Existing deployed star studio and purchase lock were retained verbatim.
- Only new production browser setting: `VITE_PUBLIC_SHOWCASES_ENABLED=true`. Existing account sync, live ownership reads and `VITE_PROFILE_REVIEW_ONLY=true` remain. Analytics stays off. Both test and live checkout controls remain off; **no real payment activation** occurred.
- Only migration applied: `20261214160000_public_collection_showcases.sql`, SHA-256 `095bd9750c16af86d30de928ef21fe576114b8675e0d80c1cc1ef32ebddcb5ab`, registered in the migration ledger. Additive service-only table/RPC; SQL-side fingerprints verified preservation of existing private profiles, continuity, payment/event and confirmation rows.
- Only new function deployed: frozen `profile-showcase`, gateway JWT verification off for anonymous reads, confirmed bearer authentication inside management operations. Server flag `ZENPLAY_PUBLIC_SHOWCASES_ENABLED=true` was enabled after deploying it disabled. No automatic publication or account backfill.

## Verification

[Evidence](evidence/showcase-hosted-20261214/) includes migration, configuration, hosted qualification, candidate hashes, public artifacts and screenshots.

- Isolated production candidate: typecheck/build/SEO and **400 application/function tests** pass.
- Existing full built-app browser suite passes: 31 static shells, eight playable games, saved progress/history, offline utilities and games, 200%/400% reflow, and explicit accepted service-worker update with retained data and no active-game reload. The previously recorded update reload failure is fixed: accepted waiting-worker activation now explicitly reloads the page while `clientsClaim` remains off.
- Permanent Solitaire design regression: **eight checks pass**, no redundant captures. Approved card composition and independent appearance settings remain.
- Hosted service: disposable confirmed accounts verify consent enforcement, anonymous allowlisted/no-store reads, account isolation, direct-table denial, untrusted-origin denial, immediate withdrawal, stable links and account-deletion cascade. Test ownership is excluded.
- Exact candidate and actual public domain: independent isolated owner and unsigned visitor browsers verify private defaults, keyboard publication consent, preview, publication, mobile fit, no private fields, noindex and withdrawal. All disposable accounts/showcases were deleted. No checkout requests were made.
- Six live pages/service-worker artifacts match the candidate, allowing only existing inert CDN discovery metadata where applicable. Privacy text is active, checkout policy remains disabled, 21 sitemap URLs and preview-alias noindex remain.
- Financial records stayed at **18 payments / 47 events / zero live payments** throughout. No provider charge or payment object was created.

Two fresh public-origin phone screenshots were inspected. This is desktop Edge with mobile emulation; physical-device, real screen-reader and wider G11/G12 product acceptance are not claimed by this targeted rollout. Previous fixture and screenshots remain intact.

## Recovery and rollback

The verified encrypted PC/external-drive backup at **17:05 UTC** was fresh at migration time and was reused. Automatic approval review rejected a redundant new external-drive export because its sensitive payload/destination were not separately authorised; that export was not performed or retried. The existing verified recovery point satisfied the migration requirement without another transfer.

The previous Pages deployment remains available for rollback. Exact new source/artifact recovery is recorded in `scripts/backup/recovery/deployed-public-showcases-20261214.json`; the previous `deployed-profile-policy-20261214.json` remains intact. No Git push or merge occurred.

For urgent sharing withdrawal, set the existing Supabase secret `ZENPLAY_PUBLIC_SHOWCASES_ENABLED=false`; anonymous reads then fail closed. To restore the frontend, use Cloudflare Pages' rollback for deployment `dc0cebe9-c2da-4dba-bcfe-261b3c577413`, and restore the production browser sharing flag to false/absent for future builds. Keep the additive table and consent rows; do not reverse the migration or restore the full database for a UI rollback. Payment controls must remain off.

Recheck current deployment and active users before any future rollback. The operations in this paragraph are recovery instructions, not actions performed during this rollout.
