# Free-release follow-up — 12 December 2026

The owner is performing the phone checks and authorised continuing the remaining free-release work, with live checkout disabled and no paid services.

**Current deployment: `d55af5b0-8568-4bb7-be7c-d93ac7072626`.** The small accessibility fixes below are public. All 21 game/discovery URLs remain indexable; private utilities and Pages hosts remain noindex. Checkout is disabled, cloud saves deferred and analytics off. No paid service, production migration, Edge Function change, account sign-in, outgoing email, real payment, commit/push/merge or new gameplay feature was introduced.

## Fixes completed

- Help's accessible name matches “Help & rules”. Display's name now includes its visible word; Sound's names include its visible on/off state. The discovery feature link includes its visible “One square. Three checks.” text.
- Display dialogs return keyboard focus using the stable control selector in both ordinary and Daily play.
- Daily calendar names include the visible weekday/date, with proper text separation and the existing progress status. The selected weekday inherits the selected button's foreground colour: **8.91:1** observed contrast, up from **1.63:1**.
- No card geometry, artwork, game rules, save format or audio-engine code changed. The one colour rule is scoped to the selected Daily calendar weekday.

## Verification

Evidence is in [free-release-final-20261212](evidence/free-release-final-20261212/).

| Check | Result |
| --- | --- |
| Unit, lint, TypeScript/build and SEO/precache | **328 unit tests passed**; lint and the exact isolated production candidate build/SEO passed. |
| All eight games | Candidate browser suite passed named controls, gameplay/navigation, saves/statistics, responsive/reflow, offline Home/eight games/nine utilities and user-controlled worker updates. No runtime errors/console warnings. [Log](evidence/free-release-final-20261212/game-browser-final.log). |
| Permanent Solitaire design | All **eight** required regressions passed. [Log](evidence/free-release-final-20261212/solitaire-design.log). |
| Daily/accessibility focus | Enlarged text, high contrast/forced colours, reduced motion, calendar naming, touch launch and Escape/focus return passed. Ordinary Solitaire's Display dialog focus return was also checked. [Evidence](evidence/free-release-final-20261212/daily/accessibility.json). |
| Sound control change | **Four production-build checks passed**: trusted tap activates actual Web Audio, mute suspends it, the muted preference survives reload without automatic playback, and keyboard activation works. System volume was unchanged. [Evidence](evidence/free-release-final-20261212/sound-controls/checks.json). This does not claim subjective listening acceptance. |
| Public deployment | **42 HTTP probes** plus client checks passed: public indexing/canonicals, private/Pages noindex, robots/sitemap, plaintext privacy contact, disabled checkout, no analytics/runtime errors, the actual 8.91:1 weekday contrast, updated control names and Escape focus return. [Evidence](evidence/free-release-final-20261212/verification.json). |

One [phone-layout calendar capture](evidence/free-release-final-20261212/accessibility-final/daily-phone.png) was inspected. Earlier evidence is preserved; no new card/layout redesign or large screenshot matrix was introduced.

## Accessibility scan: measured scope and human review

The free **axe-core 4.14.1** library ran locally in an isolated browser across **15** live/candidate pages, using WCAG 2/2.1 A/AA rules. It was fetched with a verified published integrity hash into temporary tooling; it is not a new runtime dependency or external audit service.

The initial scan had 13 rule/page findings. The corrected candidate has four contextual label-in-name findings: Sudoku's secondary remaining counts; Mahjong's illustrated tile glyphs; numbers in the discovery illustration; and symbols/letters inside reward preview artwork. Their meaningful primary labels/descriptions are retained. The review distinguishes those decorative/supplementary marks from the control's actual label, following [W3C's label-in-name guidance](https://www.w3.org/WAI/WCAG22/Understanding/label-in-name.html). No rule was globally disabled to produce a zero report. [Raw results](evidence/free-release-final-20261212/accessibility-final/results.json) and [review](evidence/free-release-final-20261212/accessibility-review.json).

**The automated scan is not reported as zero findings or full accessibility conformance.** Twenty-one rule/page checks were inconclusive and human voice/screen-reader, image readability and phone comfort remain in the owner checklist. The confirmed text-label and calendar-contrast defects were corrected.

The broader development-only audio fixture was attempted but is **not counted as passed**: an initial cold-file test assumed playback inside the existing 180ms stale-sound budget; a subsequent run encountered a local browser navigation timeout. The test now respects that existing product deadline; the audio engine was unchanged. The focused actual-production tap/keyboard/mute/reload checks above passed and cover the changed control. Existing audio unit coverage and previously recorded owner listening acceptance are retained.

## Free backup and source recovery

The native **03:45 UK-local scheduled job ran successfully**, with a verified encrypted E: copy and task result 0. No backup schedule or service was added.

The exact deployed source delta is now captured from the isolated build: **35 source files**, their hashes and **387 artifact hashes**, based on Git commit `7ba88b755256d42027a698c549396a7f0cbeea9f`. This avoids depending on memory of which uncommitted changes were published. The generated local recovery file is ignored by Git but included by the existing encrypted backup source walk. It contains code/build metadata, not server credentials or database records. [Recovery record](evidence/free-release-final-20261212/release-source-recovery.json).

The final encrypted backup **`zenplay-20261212T044004548Z-1bd6aa23`** completed at **04:40 UK time**, with matching verified PC/E: copies and seven retained snapshots. [Result](evidence/free-release-final-20261212/backup-release-final.log). The earlier isolated database restore matched all 45 tables; it was not needlessly repeated for text/CSS/test-tool changes. The source delta's embedded file hashes round-trip correctly; this is not a claim of a fresh full managed-Supabase platform restore. Keep the portable recovery key separately as described in [the runbook](ZP11-BACKUP-RECOVERY.md).

The local browser test helper also now closes its owned browser through CDP: Edge's Windows launcher can exit before the real browser process, making launcher-PID shutdown insufficient. Orphaned disposable ZenPlay test processes were cleaned up, with active-controller and normal browser profiles protected and no profile directories deleted. A subsequent focused check left **zero processes** for its exact test profile. [Shutdown verification](evidence/free-release-final-20261212/browser-shutdown-check.json). These are local test-tool fixes, not website features.

## Remaining owner work

- Complete/report the [phone checklist](PHONE-RELEASE-CHECKLIST.md), including the physical installed/offline/update, zoom and VoiceOver/TalkBack parts actually available to you. An unperformed platform or step stays “not tested”.
- Give the consolidated final visual/listening acceptance, or explicit deferrals, for the remaining owner gates. The phone checklist includes the relevant game/profile/appearance/audio checks; previously approved work is not being reopened.
- Keep a separate safe copy of the portable recovery key; do not send it in chat or place it next to the encrypted HDD snapshots.

No further PC-side defect was identified in these completed checks. Search Console/Bing ownership/submission is optional follow-up, not a requirement to pay for a service or block a crawlable free release. Future profile/collection purchases remain planned; live commercial verification/activation and hosted cloud-save migration remain separate work.
