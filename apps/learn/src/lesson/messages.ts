import type { Lang, Lesson, PlayerMessage } from '@kopila/core';

export type PageLessonProps = {
  lesson: Lesson;
  lang: Lang;
  onLeave: () => void;
  onLang: (lang: Lang) => void;
};

export const readMessage = (text: string) => JSON.parse(text) as PlayerMessage;
