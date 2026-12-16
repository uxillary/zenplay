# Search Console submission and live eligibility — 16 December 2026

After the owner completed property verification, the requested sitemap submission and five live URL inspections were completed in the verified `https://playadfree.games/` property.

## Sitemap

Submitted `https://playadfree.games/sitemap.xml` once. Google displayed “Sitemap submitted successfully”. The processed report shows **Success**, submitted and last read **16 December 2026**, with **46 discovered pages** and zero videos. A fresh public fetch also returns HTTP 200 and 46 URL entries. The previous release's 44-URL count is historical; the current live sitemap and Google report agree.

## New page results

| Page | Stored index report before live test | Google live test |
| --- | --- | --- |
| [Printable Word Searches](https://playadfree.games/discover/printable-word-searches/) | URL is unknown to Google | Page can be indexed |
| [Sudoku vs Word Search](https://playadfree.games/discover/sudoku-vs-word-search/) | Discovered — currently not indexed | Page can be indexed |
| [Browser game saves](https://playadfree.games/discover/browser-game-saves/) | URL is unknown to Google | Page can be indexed |
| [Sudoku mistakes without duplicates](https://playadfree.games/discover/sudoku-mistakes-no-duplicates/) | Discovered — currently not indexed | Page can be indexed |
| [Similar country flags](https://playadfree.games/discover/similar-country-flags/) | URL is unknown to Google | Page can be indexed |

For every live test, Google Inspection Tool smartphone reported **Crawl allowed: Yes**, **Page fetch: Successful**, **Indexing allowed: Yes**, and the exact inspected URL as the user-declared canonical. Each page also had one valid Breadcrumbs item. Google-selected canonical remains determined after indexing.

These results establish live eligibility, not completed indexing or rankings. The stored reports had not indexed any of these five URLs at inspection time. No cause for crawl scheduling is inferred from those reports. Individual Request indexing buttons were not used; the requested sitemap submission and live tests were completed without repeated submissions.

## Evidence and scope

[Structured results](evidence/search-console-20261216/search-console-results.json) preserve the sitemap result, current live count, per-page stored/live status, crawl permissions and displayed test times. Earlier direct HTTP/canonical/robots checks remain in `live-eligibility.json`; they were captured before the owner's later sitemap additions and retain their original 44-URL snapshot.

The [successful Sitemaps report](https://search.google.com/search-console/sitemaps?resource_id=https%3A%2F%2Fplayadfree.games%2F) is left open for the owner. No website code, deployment, account permissions or verification configuration was changed in this task. No unrelated Search Console property was modified.

Google's [URL Inspection documentation](https://support.google.com/webmasters/answer/9012289) explains the distinction between live eligibility and the indexed version; the [Sitemaps report documentation](https://support.google.com/webmasters/answer/7451001) explains submission and processing. Review subsequent index reports and genuine query data once Google has had time to process the new pages.
