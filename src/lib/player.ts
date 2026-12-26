// Which player a lesson needs, and its page filled with that lesson's data.
import { boot as cardsBoot } from '../../core/cards';
import { boot as dokoBoot, page } from '../../core/doko';
import type { Speech } from '../../core/speech';
import { PLAYER_PAGE, STEPS_PAGE } from '../generated/player';
import type { Lesson } from './content';
import type { Lang } from './language';
import { world } from './world';

export function lessonPage(lesson: Lesson, lang: Lang, clipFor: (s: Speech) => string | undefined) {
  const boot = lesson.scene ? dokoBoot : cardsBoot;
  return page(lesson.scene ? PLAYER_PAGE : STEPS_PAGE, boot(lesson, world, clipFor, { lang, hosted: true }));
}
