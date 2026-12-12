# Public indexing enabled — 12 December 2026

**Subsequent free-release quality update:** deployment `d55af5b0-8568-4bb7-be7c-d93ac7072626` preserves these indexing/checkout/private-route settings and adds small accessibility fixes; its 42 public probes passed. [Latest PC checks and remaining owner phone work](FREE-RELEASE-FINAL-CHECKS-20261212.md). The original indexing activation below remains historical evidence.

The owner explicitly authorised enabling public search indexing while keeping live checkout disabled, and requested the exact pre-release phone checks.

Production deployment **`57cf180e-e6fb-4d7a-bd6e-177a748059f4`** is live on [playadfree.games](https://playadfree.games/). The verified public surface is Home, eight game pages and twelve discovery/guide/article pages: **21 indexable URLs**.

## Configuration and scope

- Cloudflare production branch reconfirmed as `main`. **Production only** `ZENPLAY_PRODUCTION_BRANCH=main` is now configured, and production `ZENPLAY_NOINDEX` is absent.
- Preview configuration now explicitly sets **`ZENPLAY_NOINDEX=1`**. The existing branch-match/fail-closed source predicate is unchanged.
- Explicit hostname rules keep both `https://:project.pages.dev/*` and `https://:version.:project.pages.dev/*` noindex, including the production alias and hashed deployment address. These follow [Cloudflare's documented hostname patterns](https://developers.cloudflare.com/pages/configuration/headers/#prevent-your-pagesdev-urls-showing-in-search-results).
- Profile, Settings, Support, Install, Privacy, Collections, Achievements, Journal and Daily remain noindex and excluded from the public sitemap. Daily query URLs retain that protection; private aliases redirect to the protected canonical page. Unknown pages remain 404/noindex.
- Production browser account configuration is preserved. Checkout mode remains unset, cloud-save sync remains deferred/guarded, analytics is off. No new infrastructure service or paid plan was added.

The same isolated privacy-release source was rebuilt with the production indexing configuration. The only new source change is the Pages-host noindex header protection and its regression test. Other uncommitted payment/function/migration/artwork work was excluded. No account sign-in, outbound email, payment, database migration, Edge Function deployment, commit, push or merge was performed.

## Verification

[Evidence](evidence/indexing-release-20261212/verification.json) records **42 public HTTP probes** and live browser checks:

| Surface | Observed result |
| --- | --- |
| All 21 intended public pages | HTTP 200, `index,follow` metadata, correct custom-domain canonical and no inherited noindex header. |
| [robots.txt](https://playadfree.games/robots.txt) | Allows `/` and advertises the canonical sitemap. |
| [sitemap.xml](https://playadfree.games/sitemap.xml) | XML containing exactly the intended 21 URLs; no private utility routes. |
| Private routes, Daily query and aliases | Canonical utility responses have noindex metadata/header; aliases redirect to protected canonical Profile. |
| `zenplay.pages.dev` and the new deployment hostname | HTTP 200 with `X-Robots-Tag: noindex, follow`. |
| Unknown path | HTTP 404 with noindex metadata. |
| Crawler-style requests | Home, Solitaire and the Sudoku guide return HTTP 200/indexable responses for the tested Googlebot user-agent string. This is a synthetic anonymous request, not proof of an actual Google crawl. |
| Live client navigation | Home → Profile → Home changes metadata from index to noindex and back correctly. Cloud-save controls remain absent. |
| Checkout/privacy/analytics | Public checkout button disabled with the unavailable preview; no beacon/runtime errors; privacy contact remains plaintext with no injected email-decoder script. |

**328 tests**, lint, TypeScript/build and SEO/precache verification passed. One actual [public phone-layout browser capture](evidence/indexing-release-20261212/public-home-phone.png) was inspected; it is emulation, not physical-phone acceptance. Earlier exact-candidate all-game/offline tests and the real hosted two-release save-preservation check are in [the privacy deployment report](PRIVACY-DEPLOYMENT-20261212.md). Game and payment code were not changed by this indexing activation.

Search-engine inclusion/ranking and Search Console/Bing ownership/submission have not been claimed. Public crawling/indexing is now permitted. No DNS verification token was fabricated and no webmaster account or service was added.

## Phone acceptance remaining

The exact owner checklist is [PHONE-RELEASE-CHECKLIST.md](PHONE-RELEASE-CHECKLIST.md). It covers installation, the eight games' touch controls, portrait/landscape and safe areas, save/reopen, Daily separation, flight-mode play, real text zoom/screen-reader interaction, local profiles/export/earned appearances, sound, privacy/disabled checkout and any available update prompt. It includes a short result form and distinguishes browser from home-screen app storage on iPhone.

Actual physical-device/accessibility and outstanding owner visual/listening acceptance remain open until the owner supplies results or an explicit deferral. This indexing approval does not silently close those gates or enable purchases. Future optional profile/collection purchases remain planned without paid gameplay advantages.

Rollback reference: prior privacy-only deployment **`2456f08f-4096-4dd7-b620-6faa09933be0`**. Its artifact remains globally noindex. To pause indexing again, set production `ZENPLAY_NOINDEX=1` and rebuild or roll back to that artifact; do not relax preview/private guards.
