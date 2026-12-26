// Checks one lesson against packages/content/FORMAT.md.
import { canPlay, cannotPlay, clipsOf, inlineLines, type Lesson, type World } from '@kopila/core';
import { LessonChecker } from './checker.ts';
import { checkGrownUps, checkHeader } from './header.ts';
import type { Report } from './report.ts';
import { checkSteps } from './steps.ts';

export function checkLesson(lesson: Lesson, file: string, world: World): Report {
  const checker = new LessonChecker(lesson, world);
  const { report } = checker;
  checkHeader(checker, file);
  checker.ownLines();
  for (const id of lesson.intro ?? []) checker.line(id, 'intro');
  checkSteps(checker);
  checkGrownUps(checker);

  if (lesson.scene && !canPlay(lesson)) {
    report.error('lesson', `the ${lesson.scene} scene cannot play every step type used here. Leave scene out`);
  }
  if (report.errors.length) return report;

  const reason = lesson.scene ? undefined : cannotPlay(lesson);
  if (reason) report.warn('lesson', `the app cannot play it yet: ${reason}`);
  const seen = new Set<string>();
  for (const { id } of inlineLines(lesson)) {
    if (seen.has(id)) report.error(id, 'two lines have the same name');
    seen.add(id);
  }
  // Works out every spoken line, which fails when one of them is missing.
  clipsOf(lesson, world);
  return report;
}
