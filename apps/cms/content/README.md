# Edit the learning model

Start in **Learning → Curricula**. Add a course and link its curriculum. Put modules in course order, then add lessons and choose any prerequisite lessons. Use the production stage to find unfinished work. Publishing, drafts and revisions are separate EmDash controls. All sample entries start in draft.

**Studio** also works without a course. Create a character with a portrait, voice sample and performance direction. Write a script, attach its cast or source recording, and add timed captions when available. Give each language track its own script and language tag. Link a primary script and any additional tracks from a video project. Timed cues take priority over plain text in the [Blood handoff](../BLOOD.md). Media fields use the shared EmDash library.

## Configuration and sample data

- [collections.yaml](collections.yaml) defines the reusable collections, labels, relations, validation, indexes and admin columns. The generator adds drafts, revisions, search and sidebar order. Change the model here for future installations.
- [pilot.yaml](pilot.yaml) selects one existing learning-app module, its languages and clip duration. Only the sample importer expects Kopila’s bilingual app format. The pilot includes the Sets plan, Union activities, both caption tracks, the short MP4 and the current cast.
- [seed.json](seed.json) is the generated [EmDash seed](https://docs.emdashcms.com/themes/seed-files/). The generator stages the original MP4 in ignored `assets/` because EmDash resolves local media inside the seed directory. Never commit this extra copy.

Run `npm run progress` at the repository root after editing Class 9 lesson YAML. Then run these commands in `apps/cms`.

```sh
node content/generate.ts
node content/generate.ts --check
```

To define collections without examples, run `node content/generate.ts --schema-only` and point `package.json` → `emdash.seed` to `content/schema-only.json` before initial setup. Regenerate this ignored file before builds that use it.

Generating files does not write to a database. The seed initializes a fresh CMS. For an existing CMS, apply model changes explicitly through EmDash and review migrations before modifying stored data. CMS edits stay in the database. They do not change the learning app or overwrite its YAML.
