# Heritage source drop

Place original art-only court masters and ornamental backs here. See [the exact specifications](../../../README.md). Run `npm run assets:solitaire` from the repository root; add `-- --resize` to proportionally resize matching-ratio masters. No sources are edited. Use one PNG, WebP or self-contained SVG per stable name.

Required: `jack_of_clubs`, `queen_of_clubs`, `king_of_clubs`, repeated for diamonds, hearts and spades; `back-blue`, `back-red`. Optional: `back-<name>`, `felt-<name>`, `games-room` or `background-<name>`. Numbered cards remain programmatic.

Add `provenance.json` with `creator`, `date`, `rights` and `generationNotes` (strings). Do not put invented provenance or secrets here. Processing does not constitute approval or change the production deck.

ZP04B/C: the supplied timestamp-named originals are mapped in `imports.json`; preserve those filenames and bytes. The recipe records proportional fitting, master insets and upper-half/180° derivation for exact symmetry. `npm run assets:solitaire` reproduces the selectable optional pack and generated build descriptor. Classic stays default. Inspect original/processed comparisons and excluded king alternatives in the Studio; final owner visual acceptance remains pending. See [the delivery record](../../../../planning/zenplay-2/ZP04B.md).
