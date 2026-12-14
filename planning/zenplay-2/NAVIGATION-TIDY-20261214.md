# Shared navigation · 14 December 2026

The owner reported inconsistent navigation while testing on a phone after many development iterations. This local pass replaces the competing homepage, utility, editorial, Daily Table and personal-page headers with one shared header.

## Navigation order

- Always visible: **Games → Daily Table → Discover**. Games returns to the games room; the homepage keeps its Find your game shortcut. The active destination is marked; guides/articles mark Discover as their parent.
- **Menu → Your ZenPlay:** Profile, Collections, Achievements, Journal.
- **Menu → Settings & help:** Settings, Install & offline, Privacy notice, Payment policy, Support ZenPlay.
- Collections, Achievements and Journal use the same three secondary tabs and labels. Settings topic links, policy contents, profile sections and editorial breadcrumbs remain contextual navigation.
- All ordinary and Daily games retain their compact Games/Daily Table, Help and Display header. The same menu destinations are available inside Help; boards, cards, drag previews and bottom game controls keep their space.

`src/components/UtilityNavigation.tsx` is the shared header and menu source, mounted by `AppFrame` in both the static shell and runtime app. Shared link destinations, order and labels should change there rather than through new page-specific headers. `CollectionNavigation.tsx` owns the three records tabs. Navigation CSS is scoped to these components.

Native links and disclosure semantics retain modifier clicks, new-tab behavior and operation before JavaScript. The live application keeps SPA navigation, route-heading focus and browser history. Menu controls have 44px minimum targets, visible focus, current-page markers, a close button, Escape/focus return, outside dismissal and a scrollable panel. Enlarged text reflows; the phone primary links remain in three columns. Forced-colour current states have explicit outlines.

Browser verification also found an existing Profile crash in builds without configured online accounts: two newer hooks called a synchronously throwing account lookup before their promise handlers. Both now check configuration and resolve the initial read through a promise. Guest/local profiles remain usable. No account, payment or saved-data schema changes are included.

## Evidence

New evidence is isolated in [navigation-20261214](evidence/navigation-20261214/); earlier milestone evidence remains intact. Four actual Edge screenshots were inspected: [phone homepage](evidence/navigation-20261214/home-390.png), [phone menu](evidence/navigation-20261214/menu-390.png), [phone Daily Table](evidence/navigation-20261214/daily-390.png) and [desktop Settings/menu](evidence/navigation-20261214/settings-menu-1440.png).

- `npm run test:navigation`: 23 non-game routes, shared labels/order/current state, open/closed reflow at 320/390/768/1440, 200%/400% text, touch target sizes, keyboard/close focus, modifier clicks, touch SPA navigation, browser Back/Forward, secondary tabs and shared game Help links. No runtime exceptions.
- Full unit suite: **406/406 pass**. Lint, TypeScript, SSR/production/PWA build, SEO verification and six Solitaire-artwork tests pass.
- Permanent Solitaire design regression: **8/8 pass**, separate new evidence location, redundant captures disabled. Reused after subsequent navigation-only CSS/route plumbing; no Solitaire rendering change.
- Existing built-browser suite: all eight games, 31 static shells, utility routes, legacy history, existing saves/statistics, keyboard/touch, enlarged text, preferences, offline Home/eight games/ten utilities and accepted service-worker updates pass. Zero runtime exceptions or console warnings.
- Existing Daily Table and personal-collection browser suites: six groups each pass, including independent challenge saves, history, accessibility and offline behavior. Their earlier evidence is preserved; new results are under this milestone.

The first browser attempts exposed the guest Profile crash and old navigation selectors in a regression script; these are corrected. The focused harness also needed native Enter text and boolean DOM readiness checks. The final runs above pass.

## Review and release boundary

Preview is running at `http://localhost:5196/`, or `http://192.168.1.196:5196/` from a phone on the same Wi-Fi. This is a local build for navigation review; it does not reproduce configured hosted account/payment services. Phone network reachability has not been observed from the device.

Owner visual/physical-phone acceptance remains open. Existing roadmap and Solitaire release gates remain in effect. No commit, push, merge, provider configuration, migration, payment activation or public deployment was performed. Existing unrelated work in the checkout is preserved.
