// What export-review.ts writes into lessons.js, and the page reads.
import type { Both, ButtonTexts, Lang, PreparedPerson, PreparedPicture, Settings, StepsLesson } from '@kopila/core';

export type ReviewLesson = {
  subject: string;
  /** The subject's name in the curriculum, which may be in one language only. */
  subjectTitle: Partial<Both>;
  lesson: Omit<StepsLesson, 'ui' | 'digits'>;
  people: Record<string, PreparedPerson>;
  /** The ids of its pictures in `pics` below. */
  pics: string[];
  /** The picture that stands for the lesson in the list. */
  face: string;
};

export type ReviewData = {
  grade: number;
  dokoAddress: string;
  ui: Record<Lang, ButtonTexts>;
  digits: Both;
  settings: Settings;
  guideSize: [number, number];
  pics: Record<string, PreparedPicture>;
  lessons: ReviewLesson[];
};
