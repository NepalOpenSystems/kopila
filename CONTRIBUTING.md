# Add a lesson

A lesson is one text file. [FORMAT.md](packages/content/FORMAT.md) explains every field.

Read the [teaching guide](docs/lesson-writing/teaching-guide.md) first. The [writer's brief](docs/lesson-writing/writer-brief.md) goes step by step, and [chapters.csv](docs/lesson-writing/chapters.csv) shows which chapters have no lesson yet.

1. Find the chapter's id in `packages/content/curriculum/grade-N/<subject>.json`.
2. Copy the closest lesson, or the example that shows every step type, and save it as FORMAT.md says.
3. Run `npm install` once, then `npm run check:lessons`. It says what to fix, and which pictures are still wanted. [pictures.md](docs/lesson-writing/pictures.md) lists the ones already asked for, so you can reuse them.
4. If the app can play every step, it finds the lesson by itself. Play it in both languages.

Write `{guide}` instead of a character's name, and put words that several lessons share in `packages/content/shared/lines.json`. To change characters, voices or colours, see "Change one thing, everywhere" in the README.

# Change the code

Everything is TypeScript. The README says what each package holds.

- Put anything a person may want to change, such as words, colours, names and numbers, in `packages/content`, not in the code.
- Keep one job to a file, and share what two packages need through `packages/core`.
- The tools run in Node without a build step, so imports there end in `.ts`, and `enum` and `namespace` are not allowed.
- Run `npm run check` before you send a change. It checks the lessons, packs the player and checks the types of every package.
