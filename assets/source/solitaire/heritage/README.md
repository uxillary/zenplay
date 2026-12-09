# Heritage source drop

Place original art-only court masters and ornamental backs here. See [the exact specifications](../../../README.md). Run `npm run assets:solitaire` from the repository root; add `-- --resize` to proportionally resize matching-ratio masters. No sources are edited. Use one PNG, WebP or self-contained SVG per stable name.

Required: `jack_of_clubs`, `queen_of_clubs`, `king_of_clubs`, repeated for diamonds, hearts and spades; `back-blue`, `back-red`. Optional: `back-<name>`, `felt-<name>`, `games-room` or `background-<name>`. Numbered cards remain programmatic.

Add `provenance.json` with `creator`, `date`, `rights` and `generationNotes` (strings). Do not put invented provenance or secrets here. Processing does not constitute approval or change the production deck.
