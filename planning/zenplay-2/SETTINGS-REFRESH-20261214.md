# Menus, settings and install experience · 14 December 2026

Owner requested a visual upgrade beyond the homepage, especially menus and settings, while keeping accessibility central.

## Delivered locally

- Consistent, visible Settings / Profile / Install & offline navigation, labelled icons, current-page state and Back to Games. Existing SPA navigation and modifier-click handling remain.
- Settings grouped into bordered sections with a desktop topic rail and wrapping phone links. All essential controls stay visible; section links move keyboard focus to their destination.
- Text-size, piece-size and theme previews. Selection has a checkmark, border and `aria-pressed`; native labelled checkboxes retain their checked state, with visible On/Off wording.
- Existing sound/atmosphere controls restyled within Settings; no new sound or automatic playback.
- Simple Mode explains its effective overrides and preserves individual settings for when it is turned off.
- Clearer local-data rows retain exact destructive-action confirmations, cancellation and focus return.
- Device-specific installation cards and concise offline guidance. The iPhone/iPad warning about separate saves/settings/sign-ins stays visible.
- Updated About copy removes the obsolete blanket claim that preferences and game data cannot sync; optional account controls remain in Profile.

The shared in-game accessibility dialog receives the same settings styling. Solitaire cards, court framing, appearance independence, board layout and drag rendering remain unchanged. Profile content and the separate ongoing profile-star work are preserved; only its outer utility navigation is included.

## Verification and review

New evidence is isolated in [settings-refresh-20261214](evidence/settings-refresh-20261214/). Reviewed real Edge screenshots cover desktop Settings, phone Settings, desktop installation and phone in-game preferences. Earlier milestone evidence is unchanged.

- Full unit suite: 387/387 pass.
- Lint and standard TypeScript / SSR / production / PWA build pass.
- Permanent Solitaire design regression: all eight checks pass, with new evidence location and redundant captures disabled.
- Focused production-browser checks cover 320/390/768/1440 layouts, 44px controls, 200%/400% text, persisted theme, contrast and Simple Mode, safe data cancellation, installation notices and in-game Escape/focus return.
- SEO build checks pass. The existing production-browser suite passes all eight games, 31 page shells, navigation/history, preserved saves, keyboard/touch, enlarged text, in-game preferences and offline reopening of Home, all games and ten utilities. Zero runtime exceptions or console warnings.
- **Failure at this review stage:** the final worker-update acceptance assertion times out (`accepted update reload`, `scripts/verify-seo-browser.mjs:611`). Waiting during play, explicit prompt and Later pass; the accepted update does not produce the expected reload. This repeats on one isolated retry. The update lifecycle is not changed by this visual pass. The original evidence did not qualify publication.
- **Resolved during the subsequently approved rollout:** waiting-worker activation now triggers an explicit user-accepted reload while `clientsClaim` stays off. The complete isolated-release browser suite passes, including retained saves and no active-game refresh. See [hosted rollout and fresh evidence](SHOWCASE-HOSTED-20261214.md); historical evidence is retained.

Sandboxed browser sessions initially stalled; native Windows execution resolved the tooling issue. No device or screen-reader acceptance is inferred from emulation. Physical phone/assistive-technology comfort and owner visual review remain open.

Local preview: `http://127.0.0.1:5192/settings/` and `/install/`.

No commit, push, merge, deployment, payment activation or release-gate closure is part of this pass.
