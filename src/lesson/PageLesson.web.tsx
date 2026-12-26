// The lesson player on the web: its page in a frame, with clips fetched from the site.
import { Asset } from 'expo-asset';
import { useEffect, useMemo, useRef } from 'react';
import { clipFile } from '../lib/clips';
import type { Lang } from '../lib/language';
import { lessonPage } from '../lib/player';
import type { PageProps } from './PageLesson';

export function PageLesson({ lesson, lang, onLeave, onLang }: PageProps) {
  const frame = useRef<HTMLIFrameElement>(null);
  // Built once for each lesson: a change of language inside the page must not load it again.
  const html = useMemo(() => lessonPage(lesson, lang, s => {
    const file = clipFile(s);
    return file === undefined ? undefined : new URL(Asset.fromModule(file).uri, location.href).href;
  }), [lesson]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const hear = (e: MessageEvent) => {
      if (e.source !== frame.current?.contentWindow || typeof e.data !== 'string') return;
      const m = JSON.parse(e.data) as { type: string; lang?: Lang };
      if (m.type === 'leave') onLeave();
      if (m.type === 'lang' && m.lang) onLang(m.lang);
    };
    addEventListener('message', hear);
    return () => removeEventListener('message', hear);
  }, [onLeave, onLang]);

  return <iframe ref={frame} title={lesson.title[lang]} srcDoc={html} allow="autoplay" style={{ border: 0, width: '100%', height: '100%', flex: 1, display: 'block' }} />;
}
