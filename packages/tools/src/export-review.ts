// Makes one page with every lesson of a grade that plays, to look through and try: a list, the player, and arrows
// between steps. The page itself is in review/.
//   npm run review -- <grade> <folder> [doko address]        The folder gets index.html and lessons.js.
// The doko lesson has its own player, so it is left out unless you give the web address of a page made with
// `npm run lesson`.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { inContent, jsonFilesIn, lessonFiles, loadWorld, readJson, readLesson, videoSource } from '@kopila/content/files';
import { bootSteps, cannotPlay, type Both } from '@kopila/core';
import { bundle, stylesOf } from '@kopila/player/build';
import { stop } from './command.ts';
import type { ReviewData, ReviewLesson } from './review/data.ts';

const [grade, folder, dokoAddress = ''] = process.argv.slice(2);
if (!grade || !folder) stop('Usage: npm run review -- <grade> <folder> [doko address]');
if (dokoAddress && !/^https?:\/\/[^\s'"<>\\]+$/.test(dokoAddress)) {
  stop('The doko address must start with http:// or https://');
}

type ChapterList = { title: Partial<Both>; chapters?: { id: string }[] };
/** The name of the subject that each chapter belongs to. */
const subjectOf: Record<string, Partial<Both>> = {};
for (const file of jsonFilesIn(inContent('curriculum'))) {
  const { title, chapters = [] } = readJson<ChapterList>(file);
  for (const chapter of chapters) subjectOf[chapter.id] = title;
}

const world = loadWorld();
const data: ReviewData = {
  grade: Number(grade),
  dokoAddress,
  ui: world.ui.buttons,
  digits: world.numbers.digits,
  settings: world.settings,
  guideSize: [1, 1],
  pics: {},
  lessons: [],
};
const leftOut: string[] = [];
for (const file of lessonFiles(`grade-${grade}`)) {
  const source = readLesson(file);
  const reason = source.scene ? 'its own scene' : cannotPlay(source);
  if (reason) {
    leftOut.push(`${source.id} (${reason})`);
    continue;
  }
  const { lesson, people, pics, guideSize } = bootSteps(source, world, () => undefined, { videoSrc: videoSource(source) });
  const { ui: _ui, digits: _digits, ...own } = lesson;
  Object.assign(data.pics, pics);
  data.guideSize = guideSize;
  const isRole = (id: string) => id in world.roles;
  const face = Object.keys(source.things ?? {}).find(id => data.pics[id]) ?? Object.keys(pics).find(id => !isRole(id))!;
  const entry: ReviewLesson = {
    subject: source.subject,
    subjectTitle: subjectOf[source.chapterId] ?? {},
    lesson: own,
    people,
    pics: Object.keys(pics),
    face,
  };
  data.lessons.push(entry);
}

const inReview = (file: string) => join(import.meta.dirname, 'review', file);
const read = (file: string) => readFileSync(file, 'utf8');
const licence = read(inContent('things/STAND-INS-LICENSE.txt'));
const code = await bundle(inReview('main.ts'));
const page = read(inReview('page.html'))
  .replaceAll('%GRADE%', grade)
  .replace('%CSS%', () => `${stylesOf('steps')}\n${read(inReview('style.css'))}`)
  .replace('%JS%', () => code);
mkdirSync(folder, { recursive: true });
writeFileSync(join(folder, 'lessons.js'), `/*\n${licence}*/\nwindow.LESSONS = ${JSON.stringify(data)};\n`);
writeFileSync(join(folder, 'index.html'), page);
console.log(`${data.lessons.length} lessons in ${folder}. Left out: ${leftOut.join(', ') || 'none'}`);
