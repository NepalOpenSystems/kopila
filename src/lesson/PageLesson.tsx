// The lesson player on a phone: the same page as on the web, in a web view, so a lesson looks and plays the same everywhere.
// Everything is packed in the app and nothing is loaded from a network. Clips are handed over one by one after the page opens.
import { Asset } from 'expo-asset';
import { File } from 'expo-file-system';
import { useEffect, useMemo, useRef } from 'react';
import { BackHandler } from 'react-native';
import { WebView } from 'react-native-webview';
import { clipsOf } from '../../core/speech';
import theme from '../../content/theme.json';
import { clipFile } from '../lib/clips';
import type { Lesson } from '../lib/content';
import type { Lang } from '../lib/language';
import { lessonPage } from '../lib/player';
import { world } from '../lib/world';

export type PageProps = { lesson: Lesson; lang: Lang; onLeave: () => void; onLang: (l: Lang) => void };

export function PageLesson({ lesson, lang, onLeave, onLang }: PageProps) {
  const web = useRef<WebView<object>>(null), alive = useRef(true), sent = useRef(false);
  const html = useMemo(() => lessonPage(lesson, lang, s => (clipFile(s) === undefined ? undefined : 'wait')), [lesson]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    alive.current = true;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => { onLeave(); return true; });
    return () => { alive.current = false; sub.remove(); };
  }, [onLeave]);

  async function sendClips() {
    if (sent.current) return;
    sent.current = true;
    const clips = clipsOf(lesson, world).sort((a, b) => Number(b.lang === lang) - Number(a.lang === lang));
    for (const s of clips) {
      const file = clipFile(s);
      if (file === undefined || !alive.current) continue;
      try {
        const asset = await Asset.fromModule(file).downloadAsync();
        const data = await new File(asset.localUri!).base64();
        web.current?.injectJavaScript(`window.__clip(${JSON.stringify(s.key)}, ${JSON.stringify(data)}); true;`);
      } catch {} // the page falls back to the device voice, then to tones
    }
  }
  return (
    <WebView<object>
      ref={web} source={{ html, baseUrl: 'https://lesson.invalid/' }} originWhitelist={['*']} style={{ flex: 1, backgroundColor: theme.ground }}
      mediaPlaybackRequiresUserAction={false} allowsInlineMediaPlayback domStorageEnabled bounces={false} overScrollMode="never" textZoom={100} setSupportMultipleWindows={false}
      onMessage={e => {
        const m = JSON.parse(e.nativeEvent.data) as { type: string; lang?: Lang };
        if (m.type === 'open') sendClips();
        if (m.type === 'leave') onLeave();
        if (m.type === 'lang' && m.lang) onLang(m.lang);
      }}
      onShouldStartLoadWithRequest={r => r.url === 'about:blank' || r.url.startsWith('https://lesson.invalid')}
    />
  );
}
