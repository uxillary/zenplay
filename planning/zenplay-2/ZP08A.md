# ZP08A — audio foundations and tactile gameplay feedback

**11 December 2026 — owner listening and functional acceptance confirmed; G8A closed.**
After testing the sound audition page, the owner confirmed: “The sounds and controls
work well. ZP08A is approved”. This acceptance closes ZP08A only and does not
authorise ZP08B or resolve any earlier unconfirmed gates.

The owner explicitly accepted ZP07E in this brief and authorised ZP08A. This does
not resolve ZP07A's unconfirmed acceptance, C/D's separate visual gates, the
Solitaire recovery gate or earlier physical-device/release gates. Stop after A;
ZP08B remains unstarted. No commit, push, merge, deploy or publication.

Shared lazy Web Audio service, silent default, explicit opt-in, master mute,
independent persisted effects/ambient levels, trusted gesture unlock, background
suspension and cleanup. Three-voice cap, event cooldowns and celebration priority
prevent piles of noise. Unsupported audio/storage keeps play usable. No dependency,
external service, autoplay, sample downloads or audio files in precache.

All eight UI adapters emit semantic events for accepted actions; engine and save
schemas stay intact. Matching, word discovery, placement, movement and Flags result
feedback remain visual/accessibly announced. Newly completed rounds sound once
on transition; restored finishes and reopened dialogs are silent. New emblem/reward
notices use the existing transaction/deduplication/deferral boundary. Daily games
reuse these adapters without adding progression systems.

The existing global and in-game preferences contain the same compact labelled
Sound on/off control, effects slider and Preview. Native buttons/ranges support
keyboard, touch and accessible names. Ambient level is saved but its slider is
hidden because no ambient playback is offered. Gameplay composition, Solitaire
faces/courts/drag previews, appearance/equipment and accessibility remain independent.

Six original deterministic soft textures/resonances cover twelve replaceable event
IDs. Retained 48 kHz/24-bit WAV masters and provenance are exported by
`npm run assets:audio`; browser delivery is currently procedural (zero audio bytes).
[Exact owner production and incremental replacement specification](../../assets/AUDIO.md).
`npm run dev` → `/dev/audio/` provides the small development-only audition page.
Enable sound there to listen; global Settings and each game's Display preferences
also provide enable/mute, volume and preview. ZP08B owns the final original collection.

## Verification

Results and at most two representative screenshots are retained under
[`evidence/zp08a/`](evidence/zp08a/). Automated playback checks establish behaviour
and bounded PCM/source playback, not human listening quality.

- `npm test`: 286 tests, including six audio behaviour/PCM tests.
- `npm run lint`; production build (includes TypeScript project check).
- `npm run test:audio`: actual isolated Edge playback, opt-in/reload/keyboard,
  volume/mute, responsive/enlarged text, simulated background visibility,
  all-eight-game semantic integration, deferred unlock, missing/unsupported
  replacement fallback, production-worker offline reload/play and unsupported
  AudioContext. Exactly two screenshots: phone controls and desktop audition.
- Permanent Solitaire design regression and existing gameplay/all-eight-game
  SEO/browser suites; new evidence paths prevent historical capture replacement.

All listed checks passed. The audio suite recorded real playback in all eight games, zero runtime exceptions and zero decoding for the initial set; the permanent design runner passed eight grouped checks. The final production build has 352 precache entries and no audio files. Initial simultaneous browser attempts hit CDP automation timeouts; sequential reruns passed. See [validation record](evidence/zp08a/validation.json), [phone controls](evidence/zp08a/sound-settings-phone.png) and [desktop audition](evidence/zp08a/audition-desktop.png).

## Gates

**G8A closed, 11 December 2026:** the owner approved ZP08A after listening and
testing its controls. This is listening and functional acceptance of the audio
foundations and initial replaceable sounds, not final ZP08B collection approval.
Real iOS/Safari, Android/installed PWA,
audio interruptions, headphones/speaker changes, physical touch and assistive
technology/device comfort remain release acceptance tasks. Emulated visibility
is not physical operating-system audio-focus verification. No final sound library,
ambient collection, commercial audio or new progression is approved by passing tests.

All existing save/statistics/Daily/ownership/appearance/account/SEO and PWA
update-consent contracts remain; production privacy/indexing and stable-origin
two-release installed-PWA gates remain open. Earlier unconfirmed ZP07A/C/D and
Solitaire recovery gates remain open. Stop after ZP08A; ZP08B remains unstarted
and requires a separate owner instruction.
