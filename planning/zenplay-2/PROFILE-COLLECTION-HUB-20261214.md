# Profile collection hub and opt-in public showcases

14 December 2026. The owner requested a more desirable profile hub for purchased bonus content and chose **opt-in public showcases**. After reviewing it, the owner explicitly approved hosted rollout. **Now live:** [hosted rollout, verification and recovery](SHOWCASE-HOSTED-20261214.md). The local-only boundaries below record the earlier review stage and are superseded only for this approved rollout. Live checkout remains disabled.

## Delivered locally

The private Profile now leads with the player's identity and collection: an owned-star wardrobe, purchased collection cards, earned game accessories and free keepsakes. Items show actual verified ownership or an honest unavailable/empty state. Players can wear unlocked star forms, equip earned accessories, inspect bonus collections and filter the shelf. The first six relevant forms are shown, with access to the entire unlocked wardrobe. Existing star styling, favourites, saved looks, purchase previews, confirmations and refund behaviour remain.

Private account controls are in a distinct secondary column, with clear shortcuts. Collection refreshes preserve the existing layout while a new check is in flight. Offline or failed verification removes unverified purchased appearances without deleting ownership. No save, game, artwork-collection or Solitaire face defaults change.

The separate public view at `/profile/?showcase=<opaque-link>` requires no sign-in. It contains only a separately chosen public name, the selected verified star appearance and selected purchased-collection category. It excludes email/account IDs, payment references, exact star counts/spending, receipts, game records and settings. It has no directory and is noindex; there are no uploads, biographies, comments, rankings or social feed.

Publishing requires an unchecked explicit confirmation and a previewable selection. Purchased categories require live verification for the same signed-in account; simulated purchases cannot be published by normal builds. Automatic star evolution stays automatic, while a deliberately worn form remains selected. Every visitor read rechecks **live** ownership; refunds/disputes remove or downgrade appearances, and unavailable ownership fails closed. Make private invalidates future public reads. Already-seen copies cannot be recalled. The candidate privacy notice explains this separate service and retention of its settings/consent while the account exists.

**Normal builds keep public sharing off.** `VITE_PUBLIC_SHOWCASES_ENABLED` defaults false. The server independently requires `ZENPLAY_PUBLIC_SHOWCASES_ENABLED=true`. Previewing does not publish anything, and an unchecked/new account never inherits another account's publication selection.

## Verification

Fresh evidence: [profile-hub-20261214](evidence/profile-hub-20261214/). Three real Edge screenshots: populated desktop hub, phone hub and signed-out visitor view. These are clearly labelled simulated inventory; no provider or hosted purchase occurred.

- Full application/function suite: **400 tests pass**, including public-projection, URL/noindex, authentication, explicit consent, strict request fields, public/private separation, refund revalidation, unpublishing and suspension tests.
- Focused two-browser local SDK/API fixture passes: private defaults, wearing owned forms, filters, name editing/focus return, explicit publishing, independent signed-out viewing, refund removal, unpublishing and offline publication denial. 320/390/768/1440 layouts, 200%/400% text and expanded account controls reflow without clipping. Public phone views and 200%/400% text also fit. No runtime exceptions.
- Existing star-studio regression: **19 browser scenarios pass**, with extra captures disabled. Original local simulated purchase/resumption, ownership/restoration, refund behaviour, 20 artworks, styling, favourites, saved looks, earned emblems and purchase comparisons remain. Its consent helper now uses native keyboard activation and handles an already-open checkout safely.
- Permanent Solitaire design regression: all **eight** checks pass, with captures disabled and evidence isolated here.
- Standard TypeScript/SSR/client/PWA build, lint and SEO build checks pass.
- Exact migration applied to a **new disposable native PostgreSQL cluster**: four groups pass. No profiles are automatically published; existing private profiles remain; anon/authenticated roles cannot read the table or execute the publication function; the service stores independent names/consent and opaque stable links; unpublishing and suspension work; deleting the auth account cascades only to its showcase. Temporary cluster stopped and removed. No production connection was used.

The prior [Settings milestone](SETTINGS-REFRESH-20261214.md) records an unresolved accepted service-worker-update reload check. This work does not close that existing release issue or claim physical-device/screen-reader acceptance.

## Reviewable activation scope

The additive migration is `supabase/migrations/20261214160000_public_collection_showcases.sql`, SHA-256 **095bd9750c16af86d30de928ef21fe576114b8675e0d80c1cc1ef32ebddcb5ab**. It creates a separate showcase table and service-only publish function, with no changes to private-profile or financial tables.

The new backend is only `profile-showcase`, with `index.ts`, `handler.ts`, `src/profile/collection.ts` and `src/stars/model.ts` as its local dependency closure. The client dependency is pinned to `@supabase/supabase-js@2.100.0`. A frozen copy and SHA-256 manifest are under this milestone's `backend-candidate/` evidence folder.

For the next separately approved hosted stage, refresh the existing encrypted recovery copy, apply **only this named migration** through the isolated migration process, and deploy **only this frozen function**. Its public read needs gateway JWT verification disabled (`--no-verify-jwt`); the handler still validates a confirmed user's bearer token for all private/management operations. Start with the server feature switch off. Hosted qualification must verify actual authenticated publication, independent anonymous reads, access denial, withdrawal and account-deletion cleanup using disposable accounts before general activation.

An approved frontend release must be assembled from the intended visual/public-showcase delta against the current published baseline. This checkout also contains separate in-progress star-commerce work; a broad checkout deployment is not the release candidate. Final publication requires owner visual acceptance, the hosted qualification above, the privacy-copy review and the existing release gates. None is inferred from local tests.

No production migration, function deployment, frontend publication, payment activation, commit, push or merge was performed.

## Local review

- Normal built experience, sharing disabled: `http://127.0.0.1:5192/profile/`.
- Populated **local simulation**: `http://127.0.0.1:5194/profile/`. Sign in using an `@example.test` email and code `123456`; accounts and published demo links disappear when the preview stops. The demo uses 18 simulated stars and two simulated collection entitlements. Its publication never reaches a hosted service.
- Reproduce: `node --experimental-strip-types scripts/verify-profile-hub.mjs` and `node scripts/verify-profile-showcase-db.mjs`.
