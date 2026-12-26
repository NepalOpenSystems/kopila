// Lists every picture and model that lessons ask for in docs/lesson-writing/pictures.md, so that writers use the same ids.
// Run: npm run pictures
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { lessonFiles, readJson, repoFolder, inContent, readLesson } from '@kopila/content/files';
import type { Both, Lesson } from '@kopila/core';

/** What the first lesson that names an id says about it, sorted by id. */
function collect<T>(lessons: Lesson[], entriesOf: (lesson: Lesson) => Record<string, T> | undefined): [string, T][] {
  const found = new Map<string, T>();
  for (const lesson of lessons) {
    for (const [id, entry] of Object.entries(entriesOf(lesson) ?? {})) if (!found.has(id)) found.set(id, entry);
  }
  return [...found].sort(([a], [b]) => (a < b ? -1 : 1));
}

const isExample = (file: string) => file.startsWith(inContent('lessons/examples'));
const lessons = lessonFiles()
  .filter(file => !isExample(file))
  .map(readLesson);
const pictures = collect<Both & { describe: string }>(lessons, lesson => lesson.things);
const models = collect(lessons, lesson => lesson.models);
const drawn = Object.keys(readJson<object>(inContent('things/things.json')));

const page = [
  '# Pictures and models already asked for',
  `Reuse an id when the object is the same: copy its entry into your lesson. Existing drawings: ${drawn.join(', ')}.`,
  '',
  '## Pictures',
  ...pictures.map(([id, { en, ne, describe }]) => `- \`${id}\` ${en} / ${ne}: ${describe}`),
  '',
  '## Models',
  ...models.map(([id, { describe }]) => `- \`${id}\`: ${describe}`),
];
writeFileSync(join(repoFolder, 'docs/lesson-writing/pictures.md'), page.join('\n') + '\n');
console.log(`${pictures.length} pictures, ${models.length} models`);
