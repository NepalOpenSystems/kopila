# How to write a lesson

**Class 9** uses [YAML authoring](../../docs/lesson-writing/grade-9/README.md). Run `npm run progress` to generate the app JSON. The direct JSON workflow below applies to other grades.

One JSON file is one lesson, saved as `packages/content/lessons/grade-N/<subject>/<id>.json`. No code is needed.

- A real lesson that plays today: `lessons/grade-1/maths/g1-maths-07-doko.json`
- Every step type, once: `lessons/examples/g6-science-01-example.json`
- Check your work: `npm run check:lessons -- <folder or file>`, after `npm install`. It also lists the pictures and models your lessons ask for and nobody has made yet.

## The top of the file

| Field | What it holds |
|---|---|
| `video` | Optional [timed segments with bilingual captions](../../docs/lesson-writing/grade-9/README.md#add-an-interactive-video) for Class 9 |
| `format` | `1` |
| `id` | The file name. Starts with the chapter id: `g1-maths-07`, or `g1-maths-07-doko` when a chapter has several lessons |
| `chapterId`, `topics` | Ids from `packages/content/curriculum`. `topics` only when the lesson covers part of a chapter |
| `grade`, `subject`, `listStatus` | Copied from the curriculum file (`listStatus` is its `status`) |
| `title`, `goal`, `minutes` | One goal per lesson |
| `review` | `draft`, then `checked` (fluent reader), then `approved` (teacher) |
| `teaches` | Only for language subjects: `"ne"` or `"en"`, the language being taught |
| `lines`, `steps` | See below |
| `things`, `models` | Pictures and models this lesson wants and that do not exist yet, each with a `describe` |
| `cast` | Only to change who plays a role in this one lesson: `{ "friend": "elder" }` |
| `grownups` | `idea` and `tryIt`, for the adult nearby |
| `notes` | Facts to check, sources and doubts. Never shown |
| `scene`, `cards`, `intro`, `replayFrom` | Only for the doko play. Leave them out otherwise |

## Words

Every text is `{ "en": "...", "ne": "..." }`. Text in the language being taught, which must not change when the learner switches language, is `{ "all": "..." }`.

**Never write a character's name.** Write the role in braces: `{guide}`, `{friend}`, `{elder}`, `{parent}`. The cast file decides who that is, so one change there reaches every lesson. Avoid Nepali verb endings and English pronouns that give the guide a gender. Nepali endings can follow the braces: `{guide}को`.

## What is said

`say` (a list), `ask`, `hint` and `reply` each take either:

- the id of a line, from this lesson's `lines` or from `packages/content/shared/lines.json`, or
- a line written in place: `{ "by": "friend", "face": "curious", "act": "Half to himself.", "en": "...", "ne": "..." }`

`by` is a role (`guide` if left out). `face` is `warm`, `glad`, `curious`, `hush`, `shy` or `urgent`. `act` is a private note, in English, on how to say it. It directs the voice, so write it for every spoken line in Grades 1 to 3. Use a named line when you say the same thing twice.

`hidden: true` on a line means it is spoken and not shown, for example when the child must listen for a sound. `silent: true` means it is shown and not spoken. Never use `hidden` above the grades that are spoken aloud. A learner who asks for it can always see a hidden line written, because some cannot hear.

In a lesson with `teaches`, the names of pictures and of characters inside `all` text are given in the language being taught.

Write whole sentences. A recording is made of each one; pieces are never joined. Which grades are spoken aloud is one setting, `speakUpToGrade` in `packages/content/config/voice.json`, so do not mark it in lessons.

## Steps

Every step has an `id` and a `type`. It may have:

- `help`: `show` (we do it), `together`, or `alone`
- `check: true`: on an `alone` step, only the first answer counts, and no help is given before it
- `say`, `ask`, `hint`
- `show`: a list of what to look at. Each is `{ "thing", "count", "label" }`, a character as `{ "who": "friend" }`, `{ "text" }`, `{ "math" }` (LaTeX) or `{ "table": { "head", "rows" } }`
  They appear in the order you write them. The learner can touch a picture to hear its name; touching never answers a question
- `about`: the id of an earlier step, such as the passage a question refers to

| `type` | The learner | Fields (optional ones in brackets) |
|---|---|---|
| `tell` | hears a story beat or an explanation | `say` or `show` |
| `example` | sees a worked example, one line at a time | `lines`: `text`, `thing` or `math`, [`say`] |
| `count` | touches each one | `thing`, `groups: [5]`, [`from: 7`, to count on from there] |
| `join` | puts two groups together | `play`, `thing`, `groups: [3, 2]` |
| `takeaway` | takes some away | `thing`, `groups: [5]`, `take: 2` |
| `make` | builds an amount | `thing`, `groups` (what is on offer), `target`, [`more`, `fewer`: what to say when there are too few or too many, instead of the shared lines] |
| `choose` | picks one | `ask`, `options`: a card with an `id`, `right: true` on one, `reply` on every wrong one (the right one may have a `reply` too) |
| `match` | pairs things up | `ask`, `pairs`: `id`, `a`, `b`, and `reply` |
| `sort` | puts things in groups | `ask`, `bins`, `items` with a `bin`, and `reply` |
| `order` | puts things in order | `ask`, `items` in the right order, and `reply` |
| `trace` | traces a letter, numeral or line | `glyph` |
| `read` | reads a passage or poem | `passage`: [`title`], `lines`, `source`. Questions are the steps after it |
| `answer` | types an answer | `ask`, `accept`, [`kind: "text"`, `tolerance`, `unit`, `replies: [{ "when", "reply" }]`], `reply` |
| `explore` | moves something and finds out | `model`, `ask`, [`settings`, `finding`] |
| `do` | does something off the screen | `say`, [`materials`] |
| `end` | hears the ending | `say` |

A **card** (an option, one side of a pair, a bin, an item) is `text`, `math`, `who`, or `thing` with an optional `count`, such as four goats.

How answers work, so that a child who cannot read can play: in the grades that are spoken aloud, the first tap on a card says it and picks it up, and a second tap on it chooses it.

A wrong answer always gets a reply that helps, then the question is asked again, then another try. Never write a score, a lost life, or "wrong".

For `join`, `play` is `watch` (we show it), `send` (the learner sends each group in) or `apart` (the groups wait apart). `draws` gives a step different numbers on each replay. Under the doko, totals stop at 6 and one group at 4.

## What plays today

A lesson without a `scene` plays every step type except `read` and `answer`. `explore` plays the model `in-and-out` only, `join` only with `"play": "send"`, and formulas, tables and `count` with `from` do not play yet. The doko scene plays `count`, `join`, `make` and `end`. The app lists a lesson only when it can play every step in it, and `npm run check:lessons` warns with the first step that cannot play. `packages/core/src/step-types.ts` is the one place that records this.

How the player treats what you write:

- An answer card is tapped twice: once to pick it up, once to choose it. Things can also be dragged.
- After two wrong answers the right one glows, so nobody gets stuck.
- The first tap says a card's own words. A card with only a picture stays quiet, because its name could give the answer away. In a language lesson it says its name when the cards on the other side show letters or words.
- Cards in `choose`, `match`, `sort` and `order` are mixed up by the player.
- A `hidden` line is heard, not shown. It is shown when the device cannot say it, or when the child asks to hear it again.
- A picture nobody has drawn uses a stand-in from `packages/content/things/stand-ins.json`, and one without a stand-in shows its name. A drawing in `packages/content/things/` always wins over a stand-in.

## Rules for good lessons

- In Grades 1 to 3 the child may not read, so each step must make sense from picture and voice.
- One idea in each lesson.
- Use things that children in different parts of Nepal see around them.
- Write your own words. The textbooks are all rights reserved, so do not copy their text, poems or pictures.
