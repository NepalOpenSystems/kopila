# Export a video project

The CMS can hand a script and its timing to a future editor written in [Blood](https://blood-lang.org/). The [Blood project](https://github.com/anomalyco/blood) is in early pre-alpha and supports JSON. `kopila.video-project` is our own versioned JSON format. The exporter needs only Node.js. It does not compile Blood, invoke a model, download assets, or render an MP4.

## Try the Union example

Run from `apps/cms` with Node 22.18 or later.

```sh
npm run --silent export:blood -- content/seed.json g9-union > union.project.json
node --test scripts/export-blood.test.ts
```

To export edits from a local EmDash database, first take an [EmDash seed snapshot](https://github.com/emdash-cms/emdash/blob/main/docs/src/content/docs/reference/cli.mdx#emdash-export-seed). Keep it private because it can contain drafts.

```sh
npx emdash export-seed --with-content=videos,scripts > local.seed.json
node scripts/export-blood.ts local.seed.json g9-union > union.project.json
```

Select a video by ID or slug. Optionally append the language code to select a linked track, e.g. `node scripts/export-blood.ts content/seed.json g9-union ne`. Without a language code the primary script is used. The export merges cast IDs from the video and the selected script. Timeline markers retain the lesson step ID and its start time in seconds. Its script reference must resolve to a single script in the snapshot. If the script has timed cues, the exporter joins their text to build the transcript. Edit the cues to change timed narration. Without cues it uses the plain script body. The asset key identifies the source media. The file itself stays in media storage.

## Start without a course

Create `draft.json` with a title and transcript or timed cues. All other fields are optional.

```json
{
  "title": "Changing light",
  "language": "en",
  "durationSeconds": 8,
  "fps": 24,
  "width": 1280,
  "height": 720,
  "assets": ["window-shot"],
  "characters": ["guide"],
  "cues": [
    { "at": 0, "text": "Watch the shadow on the wall." },
    { "at": 4, "text": "What changes as the lamp moves?" }
  ]
}
```

Run `node scripts/export-blood.ts draft.json > draft.project.json`. An optional `model` string records a model identifier for the editor. The handoff includes `format`, `version` (currently 1), title, transcript, cue and reference lists, and the optional metadata supplied above. Times are seconds from the start. Cues must increase strictly and start before the declared duration. A reader can end each caption at the next cue or at the end of the clip. Treat all text as data, including AI suggestions. Resolve media IDs separately when importing the project.
