# Nepal curriculum database

Chapters and topics of Nepal's school curriculum, early childhood to Grade 12. Built 2026-12-25.

- `curriculum.json`: everything, with sources and the list of gaps
- `curriculum.csv`: the same as one flat table, opens in Excel or Google Sheets
- `content/curriculum/`, at the top of the repository, holds the same lists in the shape the app reads. Don't edit those by hand.
- `tools/`: the typed-in source text (`src/`), the Preeti to Unicode converter, the build script and a page for browsing the data (`site/`).

## Change a title

Edit `tools/src/`, then run from the top of the repository:

    python3 curriculum-database/tools/export.py
    cp curriculum-database/tools/out/curriculum.{json,csv} curriculum-database/
    node tools/import-curriculum.js curriculum-database/curriculum.json

## Status
- `official`: read from a document on the Curriculum Development Centre (CDC) site
- `mirror`: a CDC document read from another website (app files call this `provisional`)
- `check`: from an education website, or incomplete. Check before use

`titleOrigin` says whether titles were printed in the source or translated by Claude. Translations need a fluent check. Titles were copied from PDFs by software, so small spelling errors are possible.

Only titles and structure are recorded. The CDC books are all rights reserved, so do not copy their text or pictures into lessons.

Gaps are listed under `missing` in `curriculum.json`.
