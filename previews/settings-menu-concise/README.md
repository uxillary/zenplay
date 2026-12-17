# Concise Settings and menus — preview only

**Owner approved adoption, 16 December:** the main app now implements this design with real settings and navigation. See `planning/zenplay-2/SETTINGS-CONCISE-ADOPTED-20261216.md`. This retained study still uses temporary sample state. Its source-preservation check allows the three explicitly adopted app files while keeping the original baseline evidence intact. The following describes the study and its original review boundary.

The owner requested less text and scrolling, then selected Settings and menus as the focus. This separate study leaves the current app and earlier Profile studies intact.

```powershell
npx vite --config previews/settings-menu-concise/vite.config.mjs
```

Open http://127.0.0.1:5193/previews/settings-menu-concise/ . Choose a topic tile; All settings returns to the overview. Menu opens the compact visual navigation. Phone shows a narrow frame on a desktop. All sample preferences reset on reload; the Sound controls remain silent.

The current Settings page stacks eight sections. The study replaces that stack with eight visual topic tiles and one active section. Text size, contrast, pieces, handedness and stock draw modes use local schematic examples; approved live Solitaire cards are not rendered or changed. Sound/atmosphere, Simple Mode, paper choices and the five distinct data actions remain reachable. Simple Mode uses the existing pure effective-settings function and keeps individual choices for restoration. Confirmation details preserve current deletion boundaries; Keep data receives focus. No destructive handler is connected.

The menu keeps the three primary links and ten existing secondary destinations. Labelled tiles group Play, Your space, and Comfort & help; privacy, payment policy and support remain directly available. Destinations other than Settings show a clearly labelled simulated-navigation dialog.

The preview imports only the pure RoomIcon and settings definitions. It does not load the app bootstrap, persistence hooks, account/checkout services, audio service or service worker. Styling and entry point are isolated; no public release, production integration or approval-gate change is included. Ten app-source hashes in the review evidence are checked before and after browser verification.

```powershell
npx tsc --project previews/settings-menu-concise/tsconfig.json
npx eslint previews/settings-menu-concise/main.tsx
npx vite build --config previews/settings-menu-concise/vite.config.mjs
node previews/settings-menu-concise/verify.mjs
```

Evidence: `planning/zenplay-2/evidence/settings-menu-concise-20261216/`. The baseline review uses a disposable browser profile, not the owner's data. Phone screenshots and measured heights are local browser observations, not owner or physical-device acceptance. Baseline and proposed heights are recorded for the same 390 × 844 viewport. Preview wording/state is simulated; it is not a migration or working account implementation.

Validation passed: isolated TypeScript, focused lint and build; overview/display reflow at 320/390/1280, the other seven topics at 390, Light theme, live text changes, Simple Mode override/restoration, all 13 menu destinations, all five data-action cancellations, native dialog Escape/focus return, and protected-source hashes. No local/session storage, IndexedDB, service worker, audio playback, external requests or runtime exceptions. All eight permanent Solitaire design groups also passed with redundant captures disabled. Three proposed phone captures were visually inspected. Other working-tree edits belong to separate work and were not changed by this study.
