# Shared navigation and homepage polish · 14 December 2026

The owner selected shared navigation and homepage polish as the first step after a site review. This local pass refines the existing navigation component and games room.

- One compact desktop header, with the same Games / Daily Table / Discover links on phones and a grouped Menu. Current destinations have a quieter bordered highlight. The optional personal jewel shelf has its own row, preserving space for navigation.
- The header, homepage content and footer align. Returning players get a smaller illustrated welcome and a primary Continue action for their most recently visited valid saved game. Other saved games remain directly available below.
- Daily Table and favourites share a responsive activity area. Daily miniatures use the existing game illustrations. Empty favourites offer a useful shortcut to the library; saved favourites, recent games and Clear list remain available.
- The existing game cards, personal collections and records remain available. Game headers, Solitaire composition, saves, accessibility settings and payment controls retain their existing behaviour.

## Visual evidence

Six actual Edge captures are isolated under [home-navigation-polish-20261214](evidence/home-navigation-polish-20261214/). Earlier evidence is preserved.

- [Before phone homepage](evidence/home-navigation-polish-20261214/before/before-home-390.png) and [before phone Journal](evidence/home-navigation-polish-20261214/before/before-journal-390.png).
- [Desktop homepage](evidence/home-navigation-polish-20261214/after/after-1440.png), [phone homepage](evidence/home-navigation-polish-20261214/after/after-390.png), [returning desktop](evidence/home-navigation-polish-20261214/after/returning-1440.png) and [phone menu](evidence/home-navigation-polish-20261214/after/menu-390.png).

## Verification

- 409 application/function unit tests; six Solitaire artwork pipeline tests; typecheck, lint, production build and SEO checks pass.
- Existing navigation browser suite: 23 non-game routes; 320/390/768/1440 reflow, 200%/400% text, 44px controls, keyboard/focus, touch, browser history and game Help destinations pass.
- Existing homepage and games-room suites: fresh/returning views, the actual hero Continue action, favourites, saved-game preservation, real completion, responsive/accessibility modes, offline play and blocked-storage fallback pass.
- Existing gameplay browser suite: all eight games, responsive Help, Sudoku input/completion/persistence and offline reopening/play pass without runtime exceptions.
- All eight permanent `test:solitaire-design` groups pass. No new Solitaire captures were required; its historical evidence remains intact.

Owner visual and physical-device review remain open. This is a local candidate; no commit, push, hosted change or deployment is included. Existing programme and release gates remain unchanged.
