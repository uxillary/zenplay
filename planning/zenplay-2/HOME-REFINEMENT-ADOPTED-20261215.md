# Approved homepage refinement adopted

The owner reviewed the isolated comparison and said: “looks good, let's use the
proposed homepage please”. That authorises replacing the main homepage's
presentation with the approved design. The earlier request to keep the original
was respected during the comparison; an original reference is retained now.

## Main homepage

- Nine games retain their established order in a balanced three-column desktop
  grid. The approved phone/tablet arrangements and compact narrow-screen artwork
  carry over from the comparison.
- When favourites/recent history are empty, three illustrated starting choices
  replace the empty favourites prompt. They use the existing `onSelect` navigation
  and native links, including ordinary modified-click behaviour.
- Daily Table and weekly journeys receive the approved spacing and framing.
- Saved-game links receive the approved grouped treatment. Continue priority,
  favourite/recent state, real progression, dates and save readers are retained.

`HomeStartingChoices.tsx` is stateless. `home-refinement.css` is scoped to the
homepage's new `zen-home--refined` marker and imported after its existing styles.
App bootstrapping, game engines, save stores, account sync and production hosting
configuration are unchanged. No sample activity, paused navigation or comparison
controls enter the main site. Long resume labels can wrap at enlarged text sizes.

## Original reference

The comparison at port 5189 now uses a frozen `OriginalHomePage.tsx` and labels
its views **Original / Approved**. The component is hashed independently; the
pre-adoption source hashes and evidence remain intact. Its checks explicitly
allow the owner's approved PublicShell/main adoption while continuing to protect
the frozen original and other baseline files. It remains a sample-data preview,
without persistent writes or a service worker.

## Verification

[New evidence](evidence/home-refinement-adopted-20261215/) preserves three actual
main-site captures: fresh desktop, returning desktop and returning dark phone.
Fresh desktop and dark phone were inspected. Existing comparison captures remain
in their original milestone directory.

- Both existing games-room unit tests pass.
- Production build including TypeScript, focused lint and 56-document SEO pass.
- The existing games-room browser suite passes 17 layouts, real favourites and
  reload, keyboard focus, recent ordering, two real saved sessions, genuine Fifteen
  completion, exact Solitaire resume, 320–1440 widths, text enlargement to 400%,
  both themes, high contrast/forced colours, offline changes and blocked-storage
  fallback. No runtime exceptions. Fresh starter choices disappear when the
  personal shelf gains history/favourites.
- A separate native-input smoke check opens Sudoku from a starter shortcut using
  the existing SPA navigation and returns to its genuine Continue/recent entry.
- All eight permanent Solitaire design groups pass, with captures disabled.
- The retained comparison builds/typechecks, passes eight layout comparisons and
  its persistent-data isolation checks, without taking more screenshots.

The earlier Vite SSR unit-loader timeout is not requalified; the production SSR
and HTML checks pass separately. Unrelated full suites were not repeated. Owner
approval covers the proposed visual design; physical-device and release acceptance
remain separate.

The main preview runs at `http://127.0.0.1:5188/`, using the isolated production
output `node_modules/.tmp/home-refinement-adopted-dist`. The comparison remains at
`http://127.0.0.1:5189/previews/home-refinement/`. No migration, commit, push,
deployment, hosted mutation or publication was performed.
