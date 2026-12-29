// Everything above and below the steps.
import { basename, sep } from 'node:path';
import { inContent, jsonFilesIn, readJson } from '@kopila/content/files';
import type { LessonChecker } from './checker.ts';
import { isSet } from './report.ts';

const LESSON_FIELDS = [
  'video',
  'format',
  'id',
  'chapterId',
  'topics',
  'grade',
  'subject',
  'title',
  'goal',
  'minutes',
  'listStatus',
  'review',
  'teaches',
  'cast',
  'scene',
  'cards',
  'intro',
  'replayFrom',
  'lines',
  'things',
  'models',
  'steps',
  'grownups',
  'notes',
];

type Chapter = { grade: number; subject: string; status: string; topics: string[] };
type ChapterList = Omit<Chapter, 'topics'> & { chapters: { id: string; topics: { id: string }[] }[] };

function loadChapters(): Map<string, Chapter> {
  const chapters = new Map<string, Chapter>();
  for (const file of jsonFilesIn(inContent('curriculum'))) {
    const list = readJson<ChapterList>(file);
    for (const { id, topics } of list.chapters) chapters.set(id, { ...list, topics: topics.map(topic => topic.id) });
  }
  return chapters;
}
const chapters = loadChapters();

export function checkHeader(checker: LessonChecker, file: string): void {
  const { lesson, report, world } = checker;
  const { id, chapterId, grade, subject } = lesson;
  const error = (message: string) => report.error('lesson', message);

  checker.onlyFields(lesson, LESSON_FIELDS, 'lesson');
  if (lesson.format !== 1) error('format must be 1');
  const fileName = basename(file, '.json');
  if (id !== fileName) error(`id must match the file name, "${fileName}"`);
  if (!id?.startsWith(chapterId)) error('id must start with the chapterId');
  checkChapter(checker);

  const place = `grade-${grade}/${subject}/${id}.json`;
  const isExample = file.includes(`${sep}examples${sep}`);
  if (!isExample && !file.split(sep).join('/').endsWith(place)) error(`must be saved as ${place}`);

  checker.words(lesson.title, 'title');
  checker.words(lesson.goal, 'goal');
  if (!(lesson.minutes > 0)) error('minutes is missing');
  if (!['draft', 'checked', 'approved'].includes(lesson.review)) error('review must be draft, checked or approved');
  if (isSet(lesson.teaches) && !['ne', 'en'].includes(lesson.teaches!)) error('teaches must be "ne" or "en"');
  if (isSet(lesson.scene) && lesson.scene !== 'doko') {
    error('the only scene so far is "doko". Leave scene out for everything else');
  }

  for (const [role, character] of Object.entries(lesson.cast ?? {})) {
    checker.role(role, 'cast');
    if (!world.cast[character]) report.error('cast', `no character "${character}"`);
  }
  for (const [thing, { en, ne, describe }] of Object.entries(lesson.things ?? {})) {
    if (world.things[thing]) report.warn('things', `"${thing}" is already in the shared list, so leave it out here`);
    if (!en || !ne || !describe) report.error(`things ${thing}`, 'needs en, ne and describe');
  }
  for (const [model, { describe }] of Object.entries(lesson.models ?? {})) {
    if (!describe) report.error(`models ${model}`, 'needs describe');
    report.wanted.push(`model "${model}": ${describe || ''}`);
  }
}

function checkChapter({ lesson, report }: LessonChecker): void {
  const { chapterId, grade, subject, topics = [], listStatus } = lesson;
  const chapter = chapters.get(chapterId);
  if (!chapter) return report.error('lesson', `no chapter "${chapterId}" in packages/content/curriculum`);
  if (chapter.grade !== grade || chapter.subject !== subject) {
    report.error('lesson', `that chapter is grade ${chapter.grade} ${chapter.subject}`);
  }
  for (const topic of topics) {
    if (!chapter.topics.includes(topic)) report.error('lesson', `chapter ${chapterId} has no topic "${topic}"`);
  }
  if (listStatus !== chapter.status) {
    report.error('lesson', `listStatus must be "${chapter.status}", as in the curriculum`);
  }
}

export function checkGrownUps(checker: LessonChecker): void {
  const { idea, tryIt, honest = [] } = checker.lesson.grownups ?? {};
  checker.words(idea, 'grownups idea');
  checker.words(tryIt, 'grownups tryIt');
  for (const text of honest) checker.words(text, 'grownups honest');
}
