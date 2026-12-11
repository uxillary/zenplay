# ZP08B — ambient atmosphere and sensory polish

**11 December 2026 — consolidated B–D implementation, awaiting owner acceptance.**
The owner accepted ZP08A's sounds and controls. Those effects, six WAV masters,
recipes and semantic events are retained. This brief supersedes the earlier
effect-replacement collection plan and combines remaining B/C/D work into this
single milestone. Stop for acceptance before ZP09; no commit, push, merge or deploy.

## Delivery

- **Rainy Afternoon:** original soft rain/patter; **Midnight:** original quiet
  night breeze with a distant sparse insect chorus. Each has a 30-second stereo
  master, smooth circular seam, Opus delivery ≈211 KB and MP3 fallback ≈361 KB.
  Fireside/Garden Retreat are deferred until suitable audio exists; no empty cards.
- Compact illustrated Off/Rainy Afternoon/Midnight selector in existing global and
  in-game audio settings. Selection auditions/plays immediately, with a clear
  checkmark and status; independent ambient volume, native keyboard/touch controls,
  persistent selection and obvious Off. No homepage expansion or gameplay redesign.
- One ambient source at a time. Old scene fades out before the new one fades in;
  rapid changes discard stale work. Master mute/background stops and disconnects
  immediately, cancels requests and requires a new trusted gesture to resume.
  Off leaves effects enabled. Missing/unsupported files try MP3, then show a quiet
  retry state while gameplay/effects remain usable. No autoplay or preselection fetch.
- Limited sensory refinement: existing completion and emblem/accessory sounds
  gently lower ambience to 55% and restore it, without restarting it or changing
  their timbre. Effects, ambient volume and switching do not interrupt one another.
  Existing visual feedback, notifications and reduced-motion behaviour remain.
- Original code-authored SVG previews with preserved editable sources/provenance.
  Original stereo 48 kHz/24-bit WAVs and generation recipe are archived; incremental
  `npm run assets:ambient` verifies originals, skips intact exports and repairs
  missing/corrupt delivery files. No new dependency, external audio service or backend.

[Exact audio/art production and future incremental delivery specification](../../assets/AUDIO.md).
Use the existing `npm run dev` → `/dev/audio/` preview, or Settings → Sound →
Atmosphere. This is the same development audition interface introduced in A.

The selector also exposed a real 400% text-size defect: rem-based settings padding
could consume the entire phone content width. Padding is now capped only for global
settings; default spacing and gameplay composition are preserved. Source cleanup
does not depend on an `onended` callback from an already-suspended audio context.

## Offline and resource policy

No ambient files are precached or prefetched. Once the existing PWA setup is ready
and controls a visit, selected files enter a same-origin, ambient-only runtime cache
(four successful files, one year, ≤4 MB). Successfully cached scenes work after
offline reload. The first uncontrolled visit does not promise to cache its sounds.
Missing offline scenes remain silent with clear retry/Off controls. Prompt update,
Later, explicit Update, account/API and navigation policies are retained.

Only selected audio is decoded; two current 30-second stereo buffers retain ≈23 MB
PCM and are cleared on disposal. At most one ambient source plus the existing three
effect voices. No generation runs during play; all ambient synthesis is offline.
Master limits, loop/delivery budgets and hashes are checked. Existing saves,
statistics, Daily Table, ownership/equipment, appearance, accessibility, accounts
and SEO contracts are unchanged.

## Verification and gates

Evidence is isolated in [`evidence/zp08b/`](evidence/zp08b/) with only two screenshots:
[phone settings](evidence/zp08b/atmosphere-phone.png) and
[in-game preferences](evidence/zp08b/atmosphere-game-preferences.png).
All final checks passed: 292 tests, lint, production build, atmosphere/effect browser suites, permanent Solitaire design, gameplay, all-eight-game SEO/offline/update safety, SEO build and artwork regression. [Full validation record](evidence/zp08b/validation.json). Browser checks cover
real Opus/MP3 decoding/playback, rapid switching, no simultaneous ambient sources,
volume/effects independence, mute, simulated visibility suspension, persistence
without autoplay, actual cached offline reload/switching, missing-file handling,
real saved-game completion with ambient ducking, 320–1440px, 100/200/400% text,
dark/high contrast/forced colours and unchanged accepted effect master hashes.

**G8B remains open:** owner listening, naturalness/repetition and comfortable levels
for both scenes; visual/functional acceptance of the compact selector. Procedural
generation, waveform tests and automated playback do not establish listening quality.
Physical iOS/Safari, Android/installed PWA, actual OS interruptions, headphones and
assistive-technology/older-player comfort remain release tasks. Earlier unconfirmed
ZP07A/C/D, Solitaire recovery, artwork/release, indexing/privacy and stable-origin
two-release PWA gates remain open. G8A stays accepted. No ZP09 implementation or
deployment/publication/merge is authorised by this delivery.
