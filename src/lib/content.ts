// Finds every curriculum and lesson file by itself, so a new lesson needs no code change.
// The files are packed into the app, which is why lessons work offline on a phone.
import type { Both } from '../../content/art/art';
import settings from '../../content/settings.json';
import { canPlay } from '../../core/steps';

/** The earlier sample's own format, kept only for content/samples. New lessons follow content/FORMAT.md. */
export type Round =
  | { type: 'count'; item: string; n: number; say: Both }
  | { type: 'howmany'; item: string; n: number; say: Both; choices: number[] }
  | { type: 'give'; item: string; n: number; say: Both; tray: number };
export type Sample = { id: string; chapterId: string; title: Both; goal: Both; numbers: number[]; rounds: Round[]; end: Both };
export type Lesson = { format: 1; id: string; chapterId: string; grade: number; subject: string; title: Both; scene?: string; steps: { type: string }[] };
export type Title = Partial<Both>;
export type Chapter = { id: string; title: Title; topics: { id: string; title: Title }[] };
export type Course = { grade: number; subject: string; title: Title; status: 'official' | 'mirror' | 'check'; source: string; chapters: Chapter[] };
export type Entry = { id: string; chapterId: string; title: Both };

const courseFiles = require.context('../../content/curriculum', true, /\.json$/);
const lessonFiles = require.context('../../content/lessons', true, /grade-.*\.json$/);
const sampleFiles = require.context('../../content/samples', true, /\.json$/);

const all = <T,>(files: { keys(): string[]; (k: string): unknown }) =>
  files.keys().map(k => ({ id: k.replace(/^\.\//, '').replace(/\.json$/, ''), file: files(k) as T }));

/** A lesson's id here is its web address: "grade-1/maths/g1-maths-07-doko". */
const lessons = new Map(all<Lesson>(lessonFiles).filter(l => canPlay(l.file)).map(l => [l.id, l.file]));
const samples = new Map(all<Sample>(sampleFiles).map(s => [`samples/${s.id}`, s.file]));
export const getLesson = (id: string) => lessons.get(id);
export const getSample = (id: string) => samples.get(id);

const entries: Entry[] = [...lessons, ...samples].map(([id, l]) => ({ id, chapterId: l.chapterId, title: l.title }));
export const lessonsIn = (chapter: Chapter) => entries.filter(e => e.chapterId === chapter.id);

/** Only the courses that have something to play, lowest grade first. */
export const courses: Course[] = all<Course>(courseFiles).map(c => c.file)
  .filter(c => c.chapters.some(ch => lessonsIn(ch).length))
  .sort((a, b) => a.grade - b.grade || a.subject.localeCompare(b.subject));

/** The lesson behind the big play button: the one named in content/settings.json, or else the first. */
export function firstLesson() {
  const entry = entries.find(e => e.id === settings.featuredLesson) ?? entries[0];
  for (const course of courses) for (const chapter of course.chapters) if (entry && chapter.id === entry.chapterId) return { course, chapter, ...entry };
}
