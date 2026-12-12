# ZenPlay first-release readiness — 12 December 2026

The local free/offline candidate passes the checks below. **Public release acceptance remains open.** Live checkout stays disabled, cloud-save sync is deferred by the owner, and no paid services are needed or have been added. This is a preflight under the existing roadmap, not a claim that G12 or the outstanding owner/device gates are closed.

**Current free-release follow-up:** deployment `d55af5b0-8568-4bb7-be7c-d93ac7072626` adds the confirmed control-name/focus and Daily weekday contrast fixes. The 15-page accessibility scan is documented with contextual/inconclusive findings, not a blanket conformance claim. The 03:45 scheduled encrypted backup succeeded; the exact deployed source delta and a fresh verified PC/E: copy are preserved. [Final PC checks and remaining owner work](FREE-RELEASE-FINAL-CHECKS-20261212.md). The owner is doing the phone checklist; those results and final visual/listening acceptance remain pending. Checkout remains disabled.

**Indexing follow-up complete:** the owner explicitly authorised enabling public indexing. Deployment `57cf180e-e6fb-4d7a-bd6e-177a748059f4` now allows the 21 public game/discovery URLs; private/Pages hosts remain noindex. All 42 hosted probes and client metadata/checkout checks passed. [Current indexing report](INDEXING-RELEASE-20261212.md). The remaining phone acceptance work is specified in [the owner checklist](PHONE-RELEASE-CHECKLIST.md). Earlier statements about blocked public indexing are historical.

**Current public follow-up:** the owner subsequently authorised publication. The privacy page/links and matching local-progress guard are now live in deployment `2456f08f-4096-4dd7-b620-6faa09933be0`. The actual hosted update preserved the saved hand and worked offline; 31 public HTTP checks passed. The compatible `ws` patch clears the production dependency audit. [Deployment and remaining gates](PRIVACY-DEPLOYMENT-20261212.md). The privacy publication gate is complete; indexing and owner/device acceptance remain open. Earlier local-only/404 observations below are historical.

**Subsequent privacy completion:** at the owner's request, the free notice is finished and `/privacy/` plus Home/Profile/Settings/library links are implemented in the local candidate. [Delivery and fresh checks](ZP11-PRIVACY-FREE-RELEASE.md). The historical public 404 observation below remains true of the previously deployed build; publication is still part of the final release. The privacy task is no longer an unwritten page or a request for more seller details. Optional future profile/collection purchases remain planned; live checkout stays disabled.

## Confirmed first-release scope

- Eight free, ad-free games; existing local saves, records, Daily Table, earned achievements/accessories and preferences.
- Local progress export without an account. Clearing site data or changing device can still lose local saves; server backups do not back up players' browser storage.
- **No cloud-save sync:** public builds hide connection/retry/conflict/workspace controls and disable continuity observation/transport. The preview flag cannot enable sync in production. The explicit development fixture remains for future verification. No continuity migration was applied.
- **No live checkout:** the public unavailable preview remains disabled. The hosted test-only payment setup and receipt/refund/dispute evidence remain separate from the free release.
- English only. Translations, paid cosmetics, a native Android app and international sales remain later work.

## Fresh checks completed

All new evidence is in [release-readiness-20261212](evidence/release-readiness-20261212/); earlier milestone evidence is preserved.

| Check | Result and practical limit |
| --- | --- |
| Unit, lint, TypeScript, production build and SEO verification | **326 tests passed**; remaining commands passed. Two tests cover the production sync guard, including accidental preview values. [Unit log](evidence/release-readiness-20261212/unit.log), [build log](evidence/release-readiness-20261212/build.log). |
| All-eight-game browser suite | Passed hydration, navigation, named controls, existing saves/statistics, emulated touch/mouse, reflow, offline Home/eight games/utilities and update safety. No runtime errors or console warnings. [Log](evidence/release-readiness-20261212/seo-browser.log). Emulation is not physical touch or a real screen reader. |
| Permanent Solitaire design regression | All **8 checks passed**, including normal, accessible and Heritage drag paths. No card/layout/CSS redesign. [Log](evidence/release-readiness-20261212/solitaire-design.log). |
| Free production-build scope | Local profile/export works; cloud controls absent; no continuity requests; checkout disabled; no runtime exceptions. [Four checks](evidence/release-readiness-20261212/free-build/checks.json). The export fixture uses the real local-profile storage format and validates its contents. |
| Actual two-build PWA update | Two real Vite outputs have different hashed entry assets, HTML revisions and workers. On one loopback origin B waits during the active A game; Later keeps A; explicit Update now loads B and retains the exact hand/local storage; B Home/Solitaire reopen offline. [Four checks](evidence/release-readiness-20261212/pwa-two-builds/checks.json). This closes the local changed-assets rehearsal gap, not installed-phone or Cloudflare CDN acceptance. |
| Discovery/editorial | All **12 routes / 64 layouts**, lesson, language, links and offline checks passed. [Log](evidence/release-readiness-20261212/editorial.log). |
| Prepared account/sync development fixture | All **10 checks passed**, including isolated browser clients, conflicts, offline changes, account isolation and deletion. [Evidence](evidence/release-readiness-20261212/accounts/checks.json). Loopback simulation only; it does not release cloud saves or replace future hosted sync verification. |
| Public site, read only | Sampled Home/game/Discover/Profile/Support return 200. No analytics beacon; checkout unavailable. **Public pages remain noindex and robots disallows `/`; `/privacy/` and `/refunds/` return 404.** Sitemap contains 21 URLs. [Evidence](evidence/release-readiness-20261212/public-check.json). Hosted configuration was not changed. |

Exactly three new representative browser captures were inspected: [desktop Home](evidence/release-readiness-20261212/free-build/home-desktop.png), [phone local progress/export](evidence/release-readiness-20261212/free-build/profile-local-only-phone.png), [phone Solitaire](evidence/release-readiness-20261212/free-build/solitaire-phone.png). These do not replace the historical visual comparisons.

## Recovery and provenance already resolved

Free encrypted backups are installed on this PC and the existing E: HDD. The actual Windows scheduled action succeeded, and an isolated restore from E: matched **all 45 tables**, including Auth/private profile/test-payment records and the relevant RLS/access checks. Daily schedule: **03:45 UK local time**, with catch-up while the PC is on and the owner signed in. Keep E: connected for the second copy, or reconnect and check the pending-copy status. No paid plan is a release prerequisite. [Runbook](ZP11-BACKUP-RECOVERY.md), [restore evidence](evidence/zp11-backups/restore-check.json).

The owner still needs to keep the portable recovery key **separately** in an existing password manager or a safe offline location. Its current private file is `%LOCALAPPDATA%\ZenPlayBackup\keys\KEEP-PRIVATE-recovery-key.agekey`. Do not put it beside the HDD backups or paste it into chat. Windows account protection alone does not recover it on a replacement PC. This was a database restore rehearsal; provider/Auth/Edge Function settings and secrets still need reconfiguration during a real disaster recovery.

On 12 December the owner confirmed the supplied Heritage art was **all generated**. Its [source provenance](../../assets/source/solitaire/heritage/provenance.json) records that statement and the remaining generation-history limits; source originals and artwork are unchanged. It does not invent exclusive copyright. Classic courts retain Dmitry Fomin's [Commons CC0 source](https://commons.wikimedia.org/wiki/File:English_pattern_playing_cards_deck.svg). Flags retain their [attribution/source record](../../public/flags/ATTRIBUTION.txt); the upstream [country-flags repository](https://github.com/hampusborgos/country-flags) describes public-domain flag designs and separate usage restrictions. Original procedural audio has no third-party samples. Warm Foundations' stale pending label now reflects the recorded **11 December G8A approval**; Quiet Places' separate listening acceptance remains open. This does not grant any future sublicensing/paid-art rights.

## Remaining before the first public release

| Gate | Concrete remaining action |
| --- | --- |
| **Privacy publication — complete** | The completed free notice and links are now [published and verified](PRIVACY-DEPLOYMENT-20261212.md), dated 12 December 2026, with optional-account wording and no cloud-save promise. Continue the existing scoped manual support-retention process. Existing seller/support details are complete. Payment refund terms can remain unpublished while checkout is disabled. |
| **Real-device and accessibility acceptance** | On physical Android Chrome and iPhone Safari where those platforms will be claimed: install/open, play, rotate, background/reopen, go offline and resume, check safe areas and reachable controls, and check the user-controlled update. Give particular attention to Solitaire/Mahjong and word/number input. Record an actual screen-reader/keyboard and browser-zoom pass on the supported setup; headless labels/CSS reflow do not establish NVDA/VoiceOver/TalkBack behaviour. Confirm ordinary full-game play and comfort, rather than only screenshots. No device lab or subscription is required; record any platform not available honestly. |
| **Consolidated owner acceptance** | Review the existing [Solitaire recovery](SOLITAIRE_RECOVERY.md), [ZP07A](ZP07A.md), [ZP07C](ZP07C.md), [ZP07D](ZP07D.md), [ZP08B](ZP08B.md) and [ZP10](ZP10.md) deliveries, plus the disabled-payment scope above. Confirm which pending visuals/listening items are accepted or explicitly deferred. Previously accepted ZP05/ZP06/ZP07E/ZP08A work does not need fresh blanket approval. Cloud saves' initial-release deferral is already recorded. |
| **Indexing — complete; final owner/device acceptance remains** | Production-only branch configuration and rebuild are now [deployed and verified](INDEXING-RELEASE-20261212.md), with private/Pages hosts protected and checkout disabled. Finish physical [phone acceptance](PHONE-RELEASE-CHECKLIST.md) and the outstanding owner visual/listening review or explicit deferrals. Search Console/Bing ownership/submission is a separate discoverability operation, not a prerequisite to permitting crawling. |

Search Console/Bing verification and sitemap submission can follow publication using the real provider-issued verification values. They help discoverability, do not guarantee indexing and do not require a paid service. Do not remove the preview/private noindex protections to fix public indexing.

## Deferred rather than release blockers

Hosted cloud-save migration and real two-device sync verification; live Stripe activation, commercial/tax classification and offer acceptance; live-email settings and commercial policy publication; paid cosmetic rights/fulfilment; international sales; reviewed translations; native mobile packaging. The owner has already received and opened the manual test receipt, and hosted test-only checkout/refund/dispute checks are recorded in [payment verification](ZP11-TEST-SETUP.md). None of those results enables live checkout.

No public deployment, production migration, live payment, commit/push/merge or paid-service purchase was performed during this preflight. The working tree also contains the earlier payment/retention/backup delivery; it needs review as a whole before any release commit.
