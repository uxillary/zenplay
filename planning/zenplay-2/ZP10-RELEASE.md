# ZP10 — indexing, languages and measurement release steps

**12 December 2026 — owner-approved indexing activation completed.** The 21 intended public URLs are now indexable on the custom domain; private routes and all Pages hosts stay noindex. Production branch configuration, rebuild and 42 hosted probes passed; checkout remains disabled. [Current verification and phone acceptance checklist](INDEXING-RELEASE-20261212.md). The earlier restriction/procedure sections below are historical preparation, retained for evidence and rollback.

11 December 2026. Preparation only; production settings and services unchanged.

## Indexing readiness

The [read-only production probe](evidence/zp10/production-readonly.json) reconfirms HTTP 200 with global `X-Robots-Tag: noindex, follow`, HTML `noindex,follow` and `data-indexing="noindex"` on Home and the sampled Sudoku route. Robots disallows `/`; the live sitemap still contains the original nine public URLs. Profile and Daily remain noindex. This is not a content-quality or missing-canonical failure: sampled canonical URLs are correct.

Exact repository cause: `allowIndexing` in `src/seo/discovery.ts` requires production mode, no `ZENPLAY_NOINDEX=1`, and on Cloudflare a non-empty `ZENPLAY_PRODUCTION_BRANCH` matching `CF_PAGES_BRANCH`. `scripts/seoPrerender.ts` applies that result to HTML, robots and `_headers`. The earlier [authenticated preflight](../../context/M20C_A_RELEASE_PREFLIGHT.md#production-indexing-exact-configuration) found production branch `main` and its required environment variable absent. Current output is consistent with that finding; ZP10 did **not** re-read the authenticated dashboard and cannot assert that every hosted variable is unchanged.

Local corrections/preparation: twelve unique editorial documents join the nine original public URLs. All are prerendered for humans and crawlers, with unique metadata, canonical URLs, Article/CollectionPage and visible breadcrumbs. Utility/private routes stay out of the 21-URL sitemap, stay noindex, and now have `_headers` coverage for descendants/index aliases as well. The Vite development server now sends noindex headers for every response, and development client navigation retains noindex metadata. `/dev/*` stays noindex. Unknown built routes stay 404/noindex. Native guide links live inside closed game Help; Home gains only a navigation link. No copied SEO landing pages or crawler-only copy.

Owner procedure after explicit production approval:

1. In [Cloudflare Dashboard](https://dash.cloudflare.com/), open the existing Workers & Pages project. Reconfirm its production branch; if still `main`, set **Production only** `ZENPLAY_PRODUCTION_BRANCH=main`. Ensure Production `ZENPLAY_NOINDEX` is unset or not `1`. Keep preview branches fail-closed; set Preview-only `ZENPLAY_NOINDEX=1` for additional protection if approved. Do not change the source predicate to bypass branch checks.
2. Resolve the analytics decision below, then rebuild in that production environment. Promoting an earlier noindex artifact cannot correct its embedded meta/robots/headers. Keep the release gates for assets, devices, accounts and PWA intact.
3. Check all 21 intended public URLs, their slash/index aliases, HTTP status, canonical and robots meta/header, sitemap MIME/content, and anonymous crawler access. Public pages must have no inherited noindex header; robots must permit crawling. Verify private utilities, dated Daily queries, utility aliases, unknown paths and the preview hostname still noindex. Confirm CDN/WAF/challenges do not block ordinary search crawlers. A local test does not establish hosted WAF behaviour.
4. Recheck hydration, final HTML caching and installed/offline update behaviour after hosted HTML transformations. Retain the old build for rollback. Never force an active game to refresh.
5. Add/verify the domain in [Google Search Console](https://search.google.com/search-console/) using the **actual** DNS TXT value supplied there; [official verification steps](https://support.google.com/webmasters/answer/9008080). No token is in source. Submit `https://playadfree.games/sitemap.xml`, inspect representative Home/game/guide URLs, then request indexing. In [Bing Webmaster Tools](https://www.bing.com/webmasters/), import the verified Search Console property or follow its [verification process](https://www.bing.com/webmasters/help/add-and-verify-site-12184f8b). Do not claim that submission guarantees indexing. Existing verification/traffic reports are not available in this task.

## Analytics and privacy

The served production HTML still contains `static.cloudflareinsights.com/beacon.min.js`, including the sampled profile shell. Tokens are intentionally absent from evidence. Repository source does not install the beacon; earlier evidence identifies Pages-hosted injection. Cloudflare [documents timing collection and no cross-property individual tracking](https://developers.cloudflare.com/web-analytics/data-metrics/data-origin-and-collection/). That does not equal “no analytics” and does not settle ZenPlay’s privacy promise.

Owner decision: approve disabling the hosted beacon, or approve retaining it with accurate privacy wording and a scoped assessment. No service was activated or disabled here. If retained, review private-route exclusions and SPA reporting; do not send profile/Daily query parameters, identifiers or saved data. Prefer Search Console aggregate reports for organic landing pages before adding client measurement.

| Question | Minimal proposed measurement | Current state |
| --- | --- | --- |
| Which guides attract organic visitors? | Search Console page/query aggregates; Bing equivalent | Owner verification needed; no reports claimed |
| Do people launch games from guides? | Aggregate game ID, guide/library source, reviewed language | Typed port in `src/seo/growthMeasurement.ts`; not connected or called |
| Do visitors return? | Defer cross-session measurement unless an explicit privacy decision supports it | No fingerprint, visitor ID, new cookie or persistent activity tracker |
| Which languages are useful? | Search Console country/language context; later aggregate explicit language choices | English release only; preference remains local |
| Future conversion? | Define a specific approved conversion when commerce exists | No paid feature or purchase event |

The measurement port is inert; it records nothing and makes no network request. It intentionally has no arbitrary URL/query/player payload. Existing personal recent/favourite/progression data stays separate. No new analytics dependency or telemetry listener was added.

## Qualified internationalisation foundation

English remains the only released edition. `src/i18n/languages.ts` supplies a shared language registry, browser/preference resolution, source messages, UTC date/number formatters, language URL and alternate-link helpers. The accessible discovery selector stores `zenplay-language-v1`, recognises browser language and allows explicit English override. German/French/Spanish remain disabled pending review. Unsupported, malformed and blocked-storage cases fall back to English. English canonical routes remain stable; no `/en/` duplicates or incomplete `/de/`, `/fr/`, `/es/` routes are emitted. English and x-default alternates appear in public HTML and sitemap; private pages advertise none.

This is a foundation, not full gameplay string extraction or a reviewed translation release. Only a small common-message seed is extracted. No native-language reviewer is available, so there are no claimed reviewed pilot translations. Publication requires complete, reviewed route/interface dictionaries, game-specific terminology, metadata, help, error and accessibility strings, plus generated real locale documents before expanding the published registry. Reciprocal alternate sets must reference only existing reviewed equivalents and self-canonicals; add those generated routes to the same prerender/PWA/sitemap manifest. Do not simply flip a language flag. Inspect long German labels, French/Spanish typography, 320px/enlarged text and device keyboard/screen-reader behaviour. RTL is future scope and needs a separate layout review.

Puzzle-content boundary: language preference does not change engines, seeds, `GameId`, country IDs, saves, challenge version/date or vocabulary. Existing Word Search grids/Daily challenges remain English and guides say so. Future language-specific word banks require separate versioned content IDs and their own deterministic fixtures, with existing English daily challenges retained. Translate Flags country display labels against stable IDs; never seed from translated names. Locale must not enter existing daily IDs or replace a saved puzzle. Web/native clients can share the pure registry/message/formatting contracts; no Android application is implemented.

English guides and assets use the existing offline precache. Future complete dictionaries should be bundled with their published routes and fall back to English offline. Do not silently sync this device-local language preference until a separate sync-contract decision supports it.

## Subsequent owner-approved analytics disablement

On 11 December 2026 the owner instructed disabling Cloudflare analytics and approved the required rebuild. ZenPlay Pages analytics tag/token were cleared, then the already-published commit `7ba88b7` was rebuilt as deployment `60a02c3d-15e2-4abc-8613-c29e96a10795`. Public home/profile/support responses and a browser check now show no beacon. Public checkout remains unavailable. No uncommitted local work, indexing-policy change or new payment activation was published. [Evidence](evidence/zp11-hosted/analytics-final.json). Earlier beacon findings above remain historical evidence; disabling future collection does not imply historical data erasure.

## 12 December 2026 release preflight

**Subsequent authorised publication:** `/privacy/` and its links are now live and verified in deployment `2456f08f-4096-4dd7-b620-6faa09933be0`; [deployment report](PRIVACY-DEPLOYMENT-20261212.md). Public indexing remains unchanged/blocked, while the actual hosted offline/update check passed. The 404 observation below describes the earlier probe.

The new [read-only public check](evidence/release-readiness-20261212/public-check.json) confirms that sampled public pages still have both header/meta noindex and robots still disallows `/`. The live sitemap now contains **21 URLs**, superseding the historical nine-URL observation above. Analytics remains absent and checkout unavailable. `/privacy/` and `/refunds/` return 404. A privacy notice matching the actual free release and a fresh approved production build/configuration change remain release work; refund terms/live commercial checks can remain deferred while payments are disabled. Search Console/Bing verification is a later discoverability operation, not a paid-service requirement. See the [current scope and evidence](RELEASE-READINESS-20261212.md).
