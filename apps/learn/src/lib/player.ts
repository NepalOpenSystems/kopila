import { world } from '@kopila/content/bundled';
import { bootDoko, bootSteps, fillPage, type Lang, type Lesson, type Speech } from '@kopila/core';
import { DOKO_PAGE, STEPS_PAGE } from '@kopila/player/pages';

/** The page of the player that a lesson needs, filled with that lesson. */
export function lessonPage(lesson: Lesson, lang: Lang, clipFor: (speech: Speech) => string | undefined, videoSrc?: string): string {
  const extras = { lang, hosted: true };
  return lesson.scene
    ? fillPage(DOKO_PAGE, bootDoko(lesson, world, clipFor, extras))
    : fillPage(STEPS_PAGE, bootSteps(lesson, world, clipFor, { ...extras, videoSrc }));
}
