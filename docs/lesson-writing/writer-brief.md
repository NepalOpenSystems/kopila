# Brief for a lesson writer

**Class 9** uses [YAML authoring](grade-9/README.md). Run `npm run progress` to generate the app JSON.

For people, and for AI assistants, writing lessons for this project. Paths are from the top of the repository.

1. Read `docs/lesson-writing/teaching-guide.md` and `packages/content/FORMAT.md` in full. Look at `packages/content/lessons/examples/g6-science-01-example.json` for every step type and `packages/content/lessons/grade-1/maths/g1-maths-07-doko.json` for tone.
2. Find what the curriculum asks. Chapter titles and topics are in `packages/content/curriculum/grade-N/<subject>.json`. The learning outcomes are in the Curriculum Development Centre's own curriculum documents, at https://moecdc.gov.np. They are all rights reserved and are not in this repository: use them for scope and never quote them. If you could not read the outcomes for a grade, work from the titles and topics, keep to the plain core, and put `Scope from the title only.` in `notes`.
   `chapters.csv`, beside this file, lists every chapter and whether it has a lesson yet.
3. Write one lesson per chapter to `packages/content/lessons/grade-N/<subject>/<chapterId>.json`. Save each when finished. Where the chapter holds more than one idea, take the first essential one and list the others in `notes` as `Next lessons: ...`.
4. Characters by role only, never a name, look or voice. Give every spoken line in Grades 1-3 an `act` note that is specific to that moment. Give wrong options replies that show the thing, not just "try again".
5. Pictures: first read `docs/lesson-writing/pictures.md`, which lists every picture lessons already ask for, and reuse those ids (copy the entry into your lesson's `things`). For new ones, ids are plain English singular nouns in kebab-case (`water-pot`, not `matkaPic`), so writers working apart land on the same id. Already drawn: mango, corn, chick. Ask only for simple, single objects; at most about 8 new ones per lesson. A `tell` may use one scene picture. Never put words in a picture.
6. Do not use `scene: "doko"`. No step may depend on something the format can't express; say what is missing in your report instead.
7. Run `npm run check:lessons -- <your folder>` and fix every error and warning.
8. Then reread each lesson three times and fix what you find: as the child, tapping wrong on purpose; as a strict Nepali teacher (agreement, spelling, natural speech, `तिमी` forms throughout); as a fact checker, working every answer out again. Check that English and Nepali have the same numbers and answers, and that the right option isn't always first or longest.
9. Write files as UTF-8 with real Devanagari, not \u escapes.

A right option may carry a short `reply` too. A child who can't read must be able to follow every question by ear, so the spoken lines have to name the choices when a picture could be misread.
Good examples of the tone and of useful wrong-answer replies: `g1-maths-04.json`, `g1-nepali-01.json`, `g1-serofero-02.json`, `g1-english-02.json` under `packages/content/lessons/grade-1/`. Vary the stories: don't reuse their plots, and don't make every lesson a lost animal or a mess to tidy.

In your pull request, say which facts or Nepali phrases you doubt, and what the format could not express.
