# Profile design study 2 — review only

Open http://127.0.0.1:5192/previews/profile-concise-v2/ while the preview server runs.

```powershell
npx vite --config previews/profile-concise-v2/vite.config.mjs
```

The owner preferred the first concise preview and requested another refinement. This separate second study combines repeated profile headings into one identity card, uses a physical shelf metaphor for free keepsakes and a jewel display for optional stars, and replaces long star browsing with four five-form collections. Owned forms sit on small display stands; equipped accessories show their state. Essential visibility, consent and total/additional star prices remain beside the relevant actions.

The top bar switches First visit / Collected sample data, Phone / Full width, and Light / Dark. Earlier version opens the preserved original on the same development server. Click stars to inspect them; click an owned form to wear it in the sample. Showcase setup opens in a dialog with unchecked consent. All state is temporary React state. Publishing, buying, account actions and game navigation are simulated. No app bootstrap, account hooks, persistent storage, service worker, provider calls or production imports of this preview are added.

Only files under this preview and its new evidence folder are added. Existing Profile and shared styles remain untouched. Production implementation and publication await owner review.

Validation:

```powershell
npx tsc --project previews/profile-concise-v2/tsconfig.json
npx eslint previews/profile-concise-v2/main.tsx
npx vite build --config previews/profile-concise-v2/vite.config.mjs
node previews/profile-concise-v2/verify.mjs
```

New browser evidence: `planning/zenplay-2/evidence/profile-concise-v2-20261216/`.

Verified: focused TypeScript/lint and isolated production build; nine browser layouts across 320/390/1280, light mode, all 20 unique forms across four chapters and exact total cost, dialog dismissal/focus return, unchecked publishing consent, no external requests/persistent writes/runtime exceptions. The permanent Solitaire design runner also passes all eight groups with captures disabled and new evidence in this study's folder. Final phone, desktop collected and phone star-browser captures were inspected. Human phone comfort and owner acceptance remain open. The first preview and application source remain unchanged; nothing is published.

