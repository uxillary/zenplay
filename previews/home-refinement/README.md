# Homepage comparison — preview only

The owner first requested a comparison without replacing the current design,
then explicitly approved using the proposal. The approved layout is now adopted
in the main homepage. This separate comparison retains `OriginalHomePage.tsx`,
frozen before adoption, so the previous design remains inspectable. The original
hash manifest is historical evidence; verification permits the approved changes
to PublicShell/main while protecting the frozen original and unchanged base files.

## Compare

Open `http://127.0.0.1:5189/previews/home-refinement/` while the preview runs.

- **Original / Approved** switches the frozen original between its previous
  presentation and the approved comparison's separately scoped CSS/additions.
- **First visit / Returning player** switches controlled sample activity. Both
  designs receive the same sample data. Dates, completed counts and saved games
  are examples, not the owner's records.
- **Light / Dark** changes this preview's theme. Favourite stars work for the
  comparison and reset on refresh. Other navigation is paused with a notice.

The proposal balances the desktop library as 3 × 3, uses an illustrated starter
card instead of an empty favourites prompt, refines Daily/weekly presentation
and gives returning saves a clearer grouped treatment. The nine-game order and
existing brand artwork are retained. On phones the Flags card fills the final row;
very narrow screens use compact rows. All candidate CSS is under
`.home-refinement`; the comparison toolbar has its own `hp-` classes.

The preview has its own entry point/configuration and no app bootstrap, account,
progression hooks or service-worker registration. Its controls only use React
state. Browser checks confirm no local/session storage, IndexedDB database or
service-worker registration, including after interaction. It is served on a
separate local origin with noindex headers and is not imported into production.

## Run from the repository root in PowerShell

```powershell
npx vite build --config previews/home-refinement/vite.config.mjs
npx vite preview --config previews/home-refinement/vite.config.mjs
```

The output is isolated in `node_modules/.tmp/home-refinement-dist`.

```powershell
npx tsc --project previews/home-refinement/tsconfig.json
npx eslint previews/home-refinement/*.tsx
node previews/home-refinement/verify.mjs
```

Original comparison evidence:
`planning/zenplay-2/evidence/home-refinement-comparison-20261215/`.
Retained-preview checks after adoption:
`planning/zenplay-2/evidence/home-refinement-retained-preview-20261215/`.
The comparison runner checks original hashes, both versions at 320/390/768/1280,
the nine-game order, desktop row counts, artwork, sample favourites and returning
saves, dark-theme reflow, paused navigation and absence of persistent writes or
runtime exceptions. Four captures cover current desktop, proposed desktop/phone
and the returning state. All eight permanent Solitaire design groups also pass,
with captures disabled. Build, preview typecheck and focused lint pass.

The owner approved this visual trial and authorised its adoption. The main
homepage uses actual game data and working navigation; this comparison still
uses temporary samples. No migration is needed and nothing was committed,
pushed or published as part of adoption.
