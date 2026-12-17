# Concise Settings and menus — approved adoption

The owner approved `previews/settings-menu-concise/` and explicitly requested implementation on 16 December. The real app now uses the approved topic overview, individual settings panels and compact grouped menus. The original study remains available with simulated data. Profile studies remain separate.

Settings opens as eight visual topics, each showing its actual current choice. Only the selected topic is mounted. Desktop topic navigation and All settings preserve focus; existing `#settings-*` links still open their topic. A live display example and schematic handedness/draw previews demonstrate choices without changing the live game renderer. Simple Mode displays its effective overrides, disables overridden controls and preserves the user's individual choices for restoration. Sound and atmosphere use the existing service; accessories retain real ownership/equipment through the existing RewardChoices component. The five real data operations and their complete confirmation text/handlers are unchanged.

The shared menu includes three primary destinations, five personal destinations, Settings/install, and the three policy/support links. Native links, SPA handling, modifier clicks, active state, browser history, keyboard Escape/close focus and outside dismissal remain. The same labelled tiles appear in game Help. On phones the Settings header uses its compact brand/Menu row; other pages retain their existing closed-header composition. Existing game tables, card faces, artwork, saves, settings schema, authentication, payments and hosted configuration are unchanged.

New panel styling is scoped under `.zp-settings--concise`; menu styling stays under navigation classes. The optional expanded RewardChoices presentation is used only in Settings. In-game preferences use the same concise panel without exposing destructive data tools.

Evidence is in `evidence/settings-concise-adopted-20261216/`; original preview and earlier milestone evidence are retained. Four main-app captures cover desktop/phone Settings, phone menu and in-game preferences. Actual renders were inspected.

Passed: production TypeScript/SSR/PWA build; lint across src/scripts/previews and root config; 458 unit tests; 60-document SEO verification; 18 focused settings/install/enlarged-text layouts and interactions; 49-route navigation acceptance with open/closed menus, 44px controls, 200%/400% text, modifier clicks and history; all eight permanent Solitaire design groups. The focused settings runner also checks theme persistence, Simple Mode, all topics, all five data cancellations/focus and in-game dismissal.

The broad built-app acceptance passed all ten games' gameplay, save/resume/statistics, Help/preferences board preservation and focus return; old-save/preference preservation; touch/mouse drag; enlarged-text reflow; and offline Home, game/utility/alias/query reopening. Runtime and hydration warning lists stayed empty. Its final PWA `accepted update reload` assertion timed out after the waiting/Later checks. The full browser command therefore does not pass as a whole. Update lifecycle code was not changed by this adoption; this remaining release-level check is explicitly unqualified, not a new publication approval.

Validation runner maintenance follows the adopted UI: choose the relevant settings topic before interacting, and ignore unpainted closed-details contents in clipping measurements. Existing illustrated Help is checked through its full-rules disclosure; the generic catalogue regression now makes a real Nonograms move. The SSR fixture disables filesystem watching so concurrent review checkouts cannot trigger reloads. No game code or Help content changed for these runner corrections.

Initial sandboxed Edge runs stalled; sequential native browser runs completed the focused Settings, navigation and Solitaire checks. The isolated application preview used real app preferences on its separate loopback origin. No existing personal browser profile or live account was used for automated checks.

This is local implementation, not publication. Existing physical-device, assistive-technology and release gates remain. No commit, push, merge, deployment, provider mutation or payment activation is included.

Local built app: http://127.0.0.1:5194/settings/ while the preview server runs. It uses actual local app preferences, rather than the study's temporary examples.
