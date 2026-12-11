# Audio production — ZP08A

Initial sounds are original procedural placeholders, not the final ZP08B collection.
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

Future ambience boundary: `ambientAsset` can describe one reviewed local loop;
the service has independent gain, loop start and background/mute cleanup. The
ambient slider stays hidden while no loop exists. Future masters follow the
existing 30–60 second seamless stereo specification, 48 kHz/24-bit WAV, peaks
≤−6 dBFS; Opus/MP3 each ≤1 MB. Ambient loading/caching and owner listening/device
acceptance must be explicitly verified when a later milestone introduces it;
ZP08A does not precache or implement an ambient collection.
