// The chapter lists in packages/content/curriculum.
import type { Both } from './text.ts';

/** A title may exist in one language only. */
export type Title = Partial<Both>;

export type Topic = { id: string; title: Title };

export type Chapter = Topic & { topics: Topic[] };

export type Course = {
  grade: number;
  subject: string;
  title: Title;
  /** Whether the list was read on the official site, in a copy of the official document, or still needs a check. */
  status: 'official' | 'mirror' | 'check';
  source: string;
  chapters: Chapter[];
};
