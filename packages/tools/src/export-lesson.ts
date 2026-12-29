// Makes one lesson into a small website that works by itself, to share or to try a change quickly.
//   npm run lesson -- g1-maths-07-doko <folder> [--voices voice-trials/<name>]
import { copyFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { basename, join, resolve } from 'node:path';
import { lessonFiles, loadWorld, readLesson, videoSource } from '@kopila/content/files';
import { bootDoko, bootSteps, canPlay, fillPage, findClip, type Speech } from '@kopila/core';
import { playerPage } from '@kopila/player/build';
import { readBooks, VOICES } from './clip-books.ts';
import { option, stop } from './command.ts';

const [id, folder] = process.argv.slice(2);
const file = lessonFiles().find(lesson => basename(lesson, '.json') === id);
if (!file || !folder) stop('Usage: npm run lesson -- <lesson id> <folder>');
const lesson = readLesson(file);
if (!canPlay(lesson)) stop('The app cannot play this lesson yet');

const trial = option('voices');
const voiceFolders = [...(trial ? [resolve(trial)] : []), VOICES].map(path => ({ path, books: readBooks(path) }));
mkdirSync(join(folder, 'voice'), { recursive: true });

/** Copies a line's clip into the website. */
function clipFor(speech: Speech): string | undefined {
  const source = voiceFolders.find(({ books }) => findClip(speech, books));
  if (!source) return;
  const clip = `voice/${speech.name}.mp3`;
  copyFileSync(join(source.path, speech.character, speech.home, `${speech.name}.mp3`), join(folder, clip));
  return clip;
}

const world = loadWorld();
const boot = lesson.scene ? bootDoko(lesson, world, clipFor) : bootSteps(lesson, world, clipFor, { videoSrc: videoSource(lesson) });
const page = fillPage(await playerPage(lesson.scene ?? 'steps'), boot);
const title = `${lesson.title.en} · ${lesson.title.ne}`;
writeFileSync(
  join(folder, 'index.html'),
  page.replace('<title>Lesson</title>', () => `<title>${title}</title>`),
);
console.log(`${folder}/index.html, with ${Object.keys(boot.clips).length} recorded clips`);
