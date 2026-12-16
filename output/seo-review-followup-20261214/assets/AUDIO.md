# Audio production — ZP08A / consolidated ZP08B

The owner accepted ZP08A's sounds and controls on 11 December 2026; retain those
effects. The new ZP08B brief consolidates remaining B–D work into ambient atmosphere
and limited sensory polish. It supersedes the earlier plan to replace this effect set.
`src/audio/catalogue.ts` owns semantic IDs and optional file descriptors;
`src/audio/synthesis.ts` owns six deterministic recipes. Engines/saves contain no
audio paths. Nothing is downloaded, decoded or synthesised before player opt-in
and gesture activation. Audio is always supplementary to existing visual/spoken feedback.

## Event and source contract

| Semantic ID | Meaning | Initial master / duration |
| --- | --- | --- |
| `card-move` | Accepted Solitaire movement | `brush.wav` / 140 ms |
| `card-turn` | Stock deal/recycle; Pairs reveal | `paper.wav` / 90 ms |
| `tile-select` | Free Mahjong tile selected | `tap.wav` / 90 ms |
| `match` | Pairs/Mahjong pair removed | `match.wav` / 320 ms |
| `number-place` | Sudoku entry/note | `tap.wav` / 90 ms |
| `word-found` | Newly found Word Search word | `match.wav` / 320 ms |
| `piece-move` | Accepted Fifteen/Noughts move, including computer | `wood.wav` / 90 ms |
| `quiz-correct` | Correct Flags answer | `match.wav` / 320 ms |
| `quiz-incorrect` | Incorrect Flags answer; visual correction remains | `paper.wav` / 90 ms |
| `complete` | Newly completed game/round, neutral for losses/draws | `resolve.wav` / 720 ms |
| `achievement` | Visible new emblem notice after completion closes | `resolve.wav` / 720 ms |
| `reward` | Visible new accessory notice, including combined unlocks | `resolve.wav` / 720 ms |

Preserved initial masters: `assets/source/audio/warm-foundations/`. Run
`npm run assets:audio` to export/verify the exact mono 48 kHz/24-bit PCM WAVs and
`provenance.json` from the recipes. Existing differing WAVs are never overwritten;
revised recipes require a new pack directory. Six masters total 209,067 bytes.
The browser uses lazy PCM recipes: **zero delivery audio bytes** for ZP08A.

## Incremental owner workflow

1. Retain new unprocessed originals under `assets/source/audio/<pack>/originals/`.
   Add approved export masters at `assets/source/audio/<pack>/<event-id>-v1.wav`,
   one event at a time. Lowercase hyphenated names; a revision gets a new filename.
   Shared takes may map multiple events without duplicating delivery files.
2. Masters: uncompressed PCM WAV, **48,000 Hz, 24-bit, mono** effects; no clipping,
   DC offset, embedded voice or third-party samples without verified rights.
   Soft 5–10 ms attack/release, no harsh beeps, bells, casino flourishes or abrupt
   cutoffs. Movement 60–180 ms; match/discovery 180–400 ms; completion/unlock
   400–900 ms. **Hard limit 1 second**. Aim for a warm, soft paper/wood/damped
   resonance; leave silence rather than repeatedly sounding every hover/drag pixel.
3. Loudness: start around **−24 to −20 LUFS-I** for longer effects where meaningful;
   sub-400 ms transients need perceptual matching, not aggressive normalisation.
   True peaks ≤−6 dBTP recommended, absolute source/delivery peaks ≤−3 dBFS.
   Compare at the default 45% effects setting on speakers and headphones, including
   low volume. Never raise a very short tap merely to hit a LUFS target.
4. Encode reviewed browser files under `public/audio/effects/<pack>/` as **Opus
   plus MP3 fallback**, each ≤40,000 bytes; initial reviewed collection ≤240,000
   bytes per codec. No WAV browser delivery. Example PowerShell commands (FFmpeg
   installed locally; replace the pack and event names; never target the master):

   ```powershell
   New-Item -ItemType Directory -Force public/audio/effects/owner-soft
   ffmpeg -n -i assets/source/audio/owner-soft/card-move-v1.wav -map_metadata -1 -ac 1 -ar 48000 -c:a libopus -b:a 64k -vbr on -application audio public/audio/effects/owner-soft/card-move-v1.opus
   ffmpeg -n -i assets/source/audio/owner-soft/card-move-v1.wav -map_metadata -1 -ac 1 -ar 48000 -c:a libmp3lame -b:a 96k public/audio/effects/owner-soft/card-move-v1.mp3
   ffprobe -v error -show_entries stream=codec_name,sample_rate,channels:format=duration,size -of json public/audio/effects/owner-soft/card-move-v1.opus
   ffmpeg -i public/audio/effects/owner-soft/card-move-v1.mp3 -af astats -f null NUL
   Get-FileHash assets/source/audio/owner-soft/card-move-v1.wav -Algorithm SHA256
   Get-FileHash public/audio/effects/owner-soft/card-move-v1.opus -Algorithm SHA256
   ```

5. Record in `assets/source/audio/<pack>/provenance.json`: event ID(s), original
   filename(s), master/output filenames and SHA-256 hashes, creator, creation date,
   rights/licence, sample/tool/model/generation provenance, duration, channels,
   sample rate/bit depth, measured peak/loudness, output byte sizes, exact transform
   commands and review status. Unknown provenance stays unknown and unapproved.
   Retain originals and masters permanently; browser exports are replaceable.
6. After review, map just that event in `effectAssets`, e.g.
   `'card-move': { opus: '/audio/effects/owner-soft/card-move-v1.opus', mp3: '/audio/effects/owner-soft/card-move-v1.mp3' }`.
   Start `npm run dev` and open `/dev/audio/`. Enable Sound and audition each event,
   then play the affected game. No new selector, account, ownership or save field.
   This development route is noindex and absent from the production route/build.
7. Missing/unsupported files try Opus then MP3, then the procedural fallback.
   Failed assets are not retried on every move in that session. Slow loads (>180 ms)
   drop their stale event; subsequent decoded playback is immediate. No gameplay
   promise awaits sound. Re-run `npm run test:audio` after changing a descriptor;
   check the actual new file online and offline on supported browsers too.

## Playback and cache budget

Maximum three effect voices; ≥55 ms between ordinary effects, ≥100 ms for the same
event. A completion replaces active effects; celebrations share a 1.6-second guard
and protect 780 ms from ordinary sounds. Unlock sound follows the deferred visible
notice, once per notice, without stealing focus. No delayed sound queue.
An explicit Preview/audition click immediately replaces the preceding effect,
bypassing gameplay cooldowns so comparing sounds never silently ignores a choice.
Buffers are generated/decoded only when requested after activation and reused.
Mute/volume changes stop voices and invalidate pending playback; hide/pagehide
suspends the context, stops voices/loops and aborts file requests. Returning requires
another trusted gesture; missed sounds are discarded. Cleanup closes the context.
`zenplay-audio-v1` stores opt-in, master mute and independent effects/ambient levels,
separately from game/settings schemas. Reset preferences restores silent defaults.

The PWA keeps the existing consent-based update policy. No audio extension is in
precache. Reviewed effects requested after opt-in use the same-origin effects-only
runtime cache (24 files / one year, successful responses only; ≤960 KB at the
per-file budget). Use new filenames for revisions. Once fetched/cached they work
offline; uncached replacements use synthesis when unavailable. The initial recipes
work offline as soon as the application shell has been cached, without audio fetches.
No ambient files or paid packs are delivered in ZP08A.

## ZP08B — optional atmosphere

`src/audio/atmospheres.ts` supplies stable IDs, short names, illustrated preview
URLs, exact audible loop durations and Opus/MP3 descriptors. `off` is the default;
old ZP08A preferences migrate to Off without changing effects/mute/volume. Choosing
a scene is explicit opt-in and enables master sound; Off leaves effects alone.
Global and in-game audio controls share the same selector. `/dev/audio/` remains
the development audition interface; no new review website or homepage section.

| ID | Original character | Files under `quiet-places/` | Master / browser bytes |
| --- | --- | --- | --- |
| `rainy-afternoon` | Soft rainfall/patter beyond a window | `rainy-afternoon-v1.{wav,opus,mp3}` | 8,640,044 / 210,682 Opus / 360,620 MP3 |
| `midnight` | Quiet night breeze with a distant sparse insect chorus | `midnight-v1.{wav,opus,mp3}` | 8,640,044 / 212,003 Opus / 360,620 MP3 |

Both are original, seeded procedural stereo scenes; no third-party recordings.
Editable recipe and **30-second, 48 kHz/24-bit stereo WAV** masters plus hashes,
measured peak/RMS, exact export commands and provenance are preserved in
`assets/source/audio/quiet-places/`. Runtime copies are in
`public/audio/ambient/quiet-places/`. Run `npm run assets:ambient` with local FFmpeg
to verify/export this pack. Original WAVs and recipe are immutable; unchanged
outputs are verified/skipped, missing/corrupt exports are repaired. Revised
audio needs a new filename/revision. Accepted ZP08A masters/recipes are untouched.

The recipes use three seconds of circular equal-power blending and no regularly
timed melody. The player loops at the descriptor's exact master duration rather
than including MP3 encoder padding. Human listening remains the gate for naturalness,
repetition and headphone comfort; generation and waveform checks cannot grant it.
Fireside and Garden Retreat were considered but are **deferred** until suitable
original/verified licensed recordings exist. No empty/disabled scene cards ship.

Playback fades the old scene to zero over 280 ms, stops it at 300 ms, then fades
the selected scene in over 600 ms; no two ambient tracks play together. Volume
changes smooth over 120 ms. The existing completion/unlock effect briefly lowers
ambience to 55% and restores it; it does not stop/restart the loop or replace an
accepted effect. Effects previews, movement and volume remain independent.
Mute/background suspension stop and disconnect immediately, abort pending requests
and discard stale decodes. A trusted gesture is required to resume a remembered
selection. Rapid selection changes keep only the latest choice. Two decoded scenes
are retained (current 30s stereo set ≈23 MB PCM); unmount clears them. Missing or
unsupported audio tries MP3, then stays silent with a short retry state. Reselect
the card to retry. No network operation blocks gameplay.

Only selected scenes are requested, never precached/prefetched. The same-origin,
ambient-only Workbox runtime cache holds **four successful files / one year**
(≤4 MB at the existing 1 MB/file ceiling). Audio before the first worker-controlled
visit is not automatically cached; let existing offline setup finish, then play the
scene on a controlled visit. Successfully cached scenes work after offline reload;
uncached scenes fail quietly. Off and master mute remain reliable offline. Existing
prompt/Later/explicit-update, account/API and navigation cache policies are unchanged.

### Future incremental original delivery

Keep untouched originals under `assets/source/audio/<pack>/originals/`; export
`<scene-id>-v2.wav` masters beside a provenance manifest. **30–60 seconds, stereo,
48 kHz/24-bit PCM**, no DC/clipping, no sharp transients, boundary matched in value
and slope. Aim for calm programme loudness around **−26 to −22 LUFS-I**, peaks
≤−6 dBFS; a quiet night scene may sit lower. Do not normalise a sparse chorus into
an insistent lead. Review the join over at least three cycles and at the default
25% ambient level, speakers/headphones. No samples without verified usage rights.

Encode using the retained WAV (replace pack/scene/revision; never overwrite it):

```powershell
New-Item -ItemType Directory -Force public/audio/ambient/owner-places
ffmpeg -n -i assets/source/audio/owner-places/fireside-v1.wav -map_metadata -1 -ac 2 -ar 48000 -c:a libopus -b:a 64k -vbr on -application audio public/audio/ambient/owner-places/fireside-v1.opus
ffmpeg -n -i assets/source/audio/owner-places/fireside-v1.wav -map_metadata -1 -ac 2 -ar 48000 -c:a libmp3lame -b:a 96k public/audio/ambient/owner-places/fireside-v1.mp3
ffprobe -v error -show_entries stream=codec_name,sample_rate,channels:format=duration,size -of json public/audio/ambient/owner-places/fireside-v1.opus
```

Each format ≤1,000,000 bytes; current two-scene preferred-format total is 422,685
bytes. Record ID, original/master/output filenames, SHA-256 hashes, creator/date,
rights/licence, recording/generation provenance, loop treatment, actual duration,
format/channels/rate/depth, peak/loudness measurements, bytes, exact commands and
owner review status. Add one reviewed descriptor with the exact master duration;
IDs/preferences/UI types derive from it. No engine or architecture change is needed.
Verify each codec on target browsers and offline using `npm run test:atmospheres`.

### Atmosphere illustrations

Original editable SVGs and provenance: `assets/source/atmospheres/quiet-places/`;
browser copies: `public/atmospheres/{rainy-afternoon,midnight}.svg`. These are tiny
code-authored illustrations, not stock/generated photos. They enter the ordinary
artwork precache; no audio is included. DOM names/checkmarks carry state.

Optional owner upgrades/future missing scenes: **960×600 PNG masters, sRGB, 8:5**,
or self-contained SVG `viewBox="0 0 320 200"`; 8% safe inset, no text/logos/controls,
people, external fonts or scripts. Ship WebP ≤60 KB or SVG ≤20 KB per scene.
Review at 88×55 and 148×92 CSS px in both themes. Preserve sources/hashes/rights
under `assets/source/atmospheres/<pack>/`; record any AI model/tool and provenance.
Rainy Afternoon: rain-streaked window, soft greenery, warm paper/book and quiet room.
Midnight: blue-green night landscape, moon, distant trees and subtle path.
Fireside (deferred): intimate stone/brick hearth and gentle embers, warm amber with
clear dark framing. Garden Retreat (deferred): sheltered leafy garden with soft
daylight, bench/stone path, no visually implied waterfall unless the audio has one.
No missing artwork blocks the two delivered scenes; optional owner replacements
must match the actual soundscape and use a new descriptor image filename.
