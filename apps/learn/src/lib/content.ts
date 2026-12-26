// What there is to play, and where it belongs in the curriculum.
import { courses as allCourses, lessons, samples, world } from '@kopila/content/bundled';
import { canPlay, type Both, type Chapter, type Course } from '@kopila/core';

/** `id` is the web address of a lesson: "grade-1/maths/g1-maths-07-doko". */
export type Entry = { id: string; chapterId: string; title: Both };

const SAMPLES = 'samples/';

export function getLesson(id: string) {
  const lesson = lessons.get(id);
  return lesson && canPlay(lesson) ? lesson : undefined;
}
export const getSample = (id: string) => (id.startsWith(SAMPLES) ? samples.get(id.slice(SAMPLES.length)) : undefined);

const entries: Entry[] = [
  ...[...lessons].filter(([, lesson]) => canPlay(lesson)),
  ...[...samples].map(([name, sample]) => [SAMPLES + name, sample] as const),
].map(([id, { chapterId, title }]) => ({ id, chapterId, title }));

export const lessonsIn = (chapter: Chapter) => entries.filter(entry => entry.chapterId === chapter.id);

/** Only the courses that have something to play, lowest grade first. */
export const courses: Course[] = allCourses
  .filter(course => course.chapters.some(chapter => lessonsIn(chapter).length))
  .sort((a, b) => a.grade - b.grade || a.subject.localeCompare(b.subject));

/** The lesson behind the big play button: "featuredLesson" in config/settings.json, or else the first. */
export function firstLesson() {
  const entry = entries.find(({ id }) => id === world.settings.featuredLesson) ?? entries[0];
  if (!entry) return;
  for (const course of courses) {
    const chapter = course.chapters.find(({ id }) => id === entry.chapterId);
    if (chapter) return { course, chapter, ...entry };
  }
}
