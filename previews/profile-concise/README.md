# Profile design study — review only

Open http://127.0.0.1:5191/previews/profile-concise/ while the preview server runs.

```powershell
npx vite --config previews/profile-concise/vite.config.mjs
```

Based on the owner's 15 December phone recording: replace the long stacked Profile with a compact identity and Collection / Showcase / Account views. Use one illustrated empty state, a wearable artwork grid for owned stars, and an on-demand 20-form gallery. Keep consent, visibility and total star prices beside their actions.

The top bar switches First visit / Collected sample data, Phone / Full width, and Light / Dark. Click stars to inspect them; click an owned form to wear it in the sample. Showcase setup opens in a dialog with unchecked consent. All state is temporary React state. Publishing, buying, account actions and game navigation are simulated. No app bootstrap, account hooks, persistent storage, service worker, provider calls or production imports of this preview are added.

Only files under this preview and its new evidence folder are added. Existing Profile and shared styles remain untouched. Production implementation and publication await owner review.

Validation:

```powershell
npx tsc --project previews/profile-concise/tsconfig.json
npx eslint previews/profile-concise/main.tsx
npx vite build --config previews/profile-concise/vite.config.mjs
node previews/profile-concise/verify.mjs
```

New browser evidence: `planning/zenplay-2/evidence/profile-concise-preview-20261215/`.

Verified: focused TypeScript/lint and isolated production build; nine browser layouts across 320/390/1280, light mode, star selection and full-gallery costs, dialog dismissal/focus return, unchecked publishing consent, no external requests/persistent writes/runtime exceptions. The permanent Solitaire design runner also passes all eight groups with captures disabled and new evidence in this study's folder. Two rendered captures were inspected. At 390px the first-visit page is 845px high including the review toolbar. Human phone comfort and owner acceptance remain open.
