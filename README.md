# ZenPlay

ZenPlay is a calm collection of familiar games: Solitaire, Sudoku, Pairs, Word Search, Noughts & Crosses, Fifteen Puzzle, Mahjong Solitaire, and Flags. There are no adverts or tracking, and an account is optional. Accessibility settings include larger text and game pieces, high contrast, reduced motion, and Simple Mode.

## Install and offline play

Use **Install ZenPlay** when your browser offers it, or follow the browser-specific instructions in the app. On iPhone and iPad, open ZenPlay in Safari, tap **Share**, then **Add to Home Screen**.

Each game's **Help & rules** also includes **Add to home screen** guidance. Individual game manifests and icons launch directly into that game where the browser supports them. Some browsers offer only shortcuts or suppress a game's install option when ZenPlay is already installed. iOS Home Screen copies may have saves/settings separate from Safari; check continuity before switching. Clearing shared site data during removal can affect other games. See [game identity and device acceptance notes](context/M21A_GAME_IDENTITIES_AND_INSTALLATION.md).

After the app has loaded successfully and its offline copy is ready, the app and all games work without a network connection. Saved games, statistics, local profiles, and accessibility settings stay on this device. Optional account features require a connection and never block play. A new version waits for you to choose **Update now**; it does not refresh an active game automatically.

## Development

See [infrastructure/README.md](infrastructure/README.md) for the service inventory, configuration boundaries, and production verification checklist.

Use Node.js **20.19+** or **22.12+** (Node.js 24 is also supported). Install dependencies, then run:

```bash
npm install
npm run dev
```

Build and preview the production app with `npm run build` and `npm run preview`. Service workers are enabled for the production build; use `localhost` or HTTPS to test installation and offline behaviour.

Game icon assets are checked in. To regenerate them from the preserved source sheet, use `npm run generate:game-icons` with Python 3/Pillow available (or set `ZENPLAY_ICON_PYTHON`). See the milestone notes for crop/full-bleed decisions. After building, run `npm run verify:game-identities` for final manifest, icon and identity metadata checks.

## Optional online account development

Accounts are optional and appear in **Profile** only when Supabase is configured. Without configuration, ZenPlay stays local and works normally. The email address is handled by Supabase Auth and is not copied into the local profile. Connecting a profile uploads only the display name and selected favourite game after explicit confirmation. Game saves, statistics, settings, and the local profile ID stay on the device. Authentication sessions are persisted by the Supabase browser client in browser storage; the remote private profile is not cached by the app for offline use.

The Profile screen links to the ZP11 optional £2/£5/£10 support preview. Live payments remain unavailable. `npm run preview:commerce` opens a local simulation with success/failure/cancellation controls; it never connects to Stripe or takes money. [Delivery and infrastructure limits](planning/zenplay-2/ZP11.md), [owner configuration/compliance gates](planning/zenplay-2/ZP11-OWNER.md).

1. Create a Supabase project and select a region after the privacy/data-location review. Install the Supabase CLI separately (it is not an app dependency).
2. Copy `.env.example` to `.env.local` and set `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY`. The publishable key is public. Never use a secret/service-role key or database password in a `VITE_` variable.
3. In Supabase Auth, keep the intended email-confirmation policy enabled, set OTP length to six digits and expiry to 600 seconds, then configure **both** Email Templates: **Confirm sign up** and **Magic Link / OTP**. Copy the corresponding repository templates, `supabase/templates/confirmation.html` and `supabase/templates/magic_link.html`, into the dashboard. Both must use `{{ .Token }}` as a six-digit code and must not include `{{ .ConfirmationURL }}`. New accounts use Confirm sign up; existing accounts use Magic Link / OTP. ZenPlay verifies the code in the page and does not depend on a redirect or email link. Set Site URL to ZenPlay's canonical production origin and allowlist only origins actually needed elsewhere. Configure a verified production SMTP sender; the default hosted mail service is for development/testing. See Supabase's [email OTP](https://supabase.com/docs/guides/auth/auth-email-passwordless), [email templates](https://supabase.com/docs/guides/auth/auth-email-templates), [email delivery](https://supabase.com/docs/guides/auth/auth-smtp), and [redirect URL](https://supabase.com/docs/guides/auth/redirect-urls) guides.
4. For local services, start Docker and run `supabase start`. Use the local API URL and publishable key it reports in `.env.local`. Then run `supabase test db` to execute the RLS policy tests. See the current [Supabase CLI workflow](https://supabase.com/docs/guides/local-development/cli-workflows).
5. To apply the migration to a hosted project, authenticate with `supabase login`, link the project with `supabase link --project-ref <project-ref>`, review `supabase db push --dry-run`, then apply with `supabase db push`. Do not use `db reset --linked` on a production project.
6. Add the same two `VITE_` values as build-time environment variables in Cloudflare Pages. Restart the Vite dev server after changing `.env.local`.

**Current hosted account status:** the owner reports successful production verification of email OTP for new and returning accounts, sign-in/sign-out/repeat sign-in, explicit private-profile connection and field scope, and self-service deletion using a disposable account. The `delete-account` Supabase Edge Function is deployed; the test confirmed the Auth user and associated `private_profiles` row were deleted, ZenPlay returned to signed-out state, and local profile/game/save/statistics/settings/accessibility data remained intact. No privileged Supabase credential is exposed to the browser. The private-profile migration and hosted RLS tests are also reported complete. M16B account lifecycle work is complete. That hosted M16B acceptance does not cover payments. ZP11 now supplies local test-mode payment/restoration foundations; remote payment verification and payment-linked retention/deletion decisions remain gated.

## Checks

```bash
npm test
npm run typecheck
npm run lint
npm run build
```
