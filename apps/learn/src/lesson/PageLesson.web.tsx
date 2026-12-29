// The lesson player on the web: its page in a frame, with clips fetched from the site.
import { videos } from '@kopila/content/bundled';
import type { Speech } from '@kopila/core';
import { Asset } from 'expo-asset';
import { useEffect, useMemo, useRef } from 'react';
import { clipFile } from '../lib/clips';
import { lessonPage } from '../lib/player';
import { readMessage, type PageLessonProps } from './messages';

function clipAddress(speech: Speech): string | undefined {
  const file = clipFile(speech);
  return file === undefined ? undefined : new URL(Asset.fromModule(file).uri, location.href).href;
}

export function PageLesson({ lesson, lang, onLeave, onLang }: PageLessonProps) {
  const frame = useRef<HTMLIFrameElement>(null);
  // Built once for each lesson: a change of language inside the page must not load it again.
  const html = useMemo(() => {
    const file = lesson.video && videos.get(lesson.video.asset);
    const src = file === undefined ? undefined : new URL(Asset.fromModule(file).uri, location.href).href;
    return lessonPage(lesson, lang, clipAddress, src);
  }, [lesson]);

  useEffect(() => {
    const hear = (event: MessageEvent) => {
      if (event.source !== frame.current?.contentWindow || typeof event.data !== 'string') return;
      const message = readMessage(event.data);
      if (message.type === 'leave') onLeave();
      if (message.type === 'lang') onLang(message.lang);
    };
    addEventListener('message', hear);
    return () => removeEventListener('message', hear);
  }, [onLeave, onLang]);

  return <iframe ref={frame} title={lesson.title[lang]} srcDoc={html} allow="autoplay" style={FRAME} />;
}

const FRAME = { border: 0, width: '100%', height: '100%', flex: 1, display: 'block' };
