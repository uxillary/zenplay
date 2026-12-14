# ZP09 — phone and desktop owner preview

14 December 2026. The private HTTPS link is supplied in the chat, not stored in repository documentation. **G9 owner acceptance is confirmed.**

## Owner acceptance

On 14 December 2026, after receiving the phone/desktop account-sync checklist, the owner confirmed: **“tested and its all good”**. Record ZP09 as accepted following the owner's physical phone/desktop testing of the isolated preview. This initial acceptance did not authorise production changes. The owner subsequently supplied separate explicit rollout approval: **“lets do that then plz approval given”**; see the [scoped live rollout record](ZP09-LIVE-ROLLOUT-20261214.md).

## Try it

1. Open the same private link on your phone and desktop. It unlocks the preview and opens Profile.
2. Use **player@example.test** on both devices. Choose **Email me a sign-in code**, then **Get test sign-in code**. Enter the displayed six digits. Each request generates a genuine code in isolated local mail capture; no email is sent externally.
3. Choose **Connect this progress**. Play a game on one device, leave the game, and wait for **Up to date** in Profile. On the other device, use **Sync now** or **Retry**, then open the saved game. Sync waits while a game is open.
4. Try Daily Table, favourites, appearance/audio, conflicting saves and export. Use **other@example.test** to review separate-account workspaces. Accessibility controls stay device-local.
5. For offline review, first let offline preparation finish, then disconnect the phone and play. Reconnect, leave the game and sync. Account deletion is under **Manage account** and keeps local games.

Only the two test addresses are accepted. Real sign-in codes are available inside the access-protected preview; the earlier simulation's fixed code is not used here.

## Lifetime and isolation

Keep this PC awake and connected while testing. The [temporary Cloudflare tunnel](https://developers.cloudflare.com/tunnel/get-started/quick-tunnels/) connects to a loopback-only gateway. The gateway serves a separate static review build and only the required account endpoints. The database, mail service, admin APIs, source tree and private files are not exposed through it.

The review uses a persistent, unlinked Supabase stack in WSL. Production configuration, public sync availability, DNS, hosted projects and production migrations/functions were not changed. Privileged backend credentials stay local. The review build alone enables the existing development sync gate.

Run `npm run preview:account-sync -- --stop` when finished. Stopping retains test progress. Sync before stopping; restarting with `npm run preview:account-sync` produces a new private URL. Access details live only in the ignored `node_modules/.cache/zp09-account-review/control.json`.

## Verification

[Public-origin checks](evidence/zp09-owner-preview-20261214/checks.json) passed: access protection, genuine test codes in two independent browsers, an actual game move synchronising through HTTPS/real Supabase, active service worker, and deletion from the review origin while retaining local play. The smoke-test account was deleted before handoff. One phone-sized capture was inspected. The owner subsequently confirmed successful phone/desktop testing as recorded above.

The private build, scoped lint and both production-gate unit tests passed. The permanent Solitaire design regression passed all eight checks outside the sandbox; its initial sandbox browser timeout is retained separately. No gameplay styling or card composition was changed.
