// The lesson player on a phone: the same page as on the web, in a web view, so a lesson looks and plays the same
// everywhere. Everything is packed in the app and nothing is loaded from a network. Clips are handed over one by one
// after the page opens.
import { theme, world } from '@kopila/content/bundled';
import { clipsOf } from '@kopila/core';
import { Asset } from 'expo-asset';
import { File } from 'expo-file-system';
import { useEffect, useMemo, useRef } from 'react';
import { BackHandler } from 'react-native';
import { WebView } from 'react-native-webview';
import { clipFile } from '../lib/clips';
import { lessonPage } from '../lib/player';
import { readMessage, type PageLessonProps } from './messages';

/** The page needs an address to keep saved progress under. Nothing is there. */
const PAGE_ADDRESS = 'https://lesson.invalid';

async function readClip(file: number): Promise<string> {
  const { localUri } = await Asset.fromModule(file).downloadAsync();
  if (!localUri) throw new Error('the clip is not on this device');
  return new File(localUri).base64();
}

export function PageLesson({ lesson, lang, onLeave, onLang }: PageLessonProps) {
  const web = useRef<WebView<object>>(null);
  const isOpen = useRef(true);
  const hasSentClips = useRef(false);
  // Built once for each lesson: a change of language inside the page must not load it again.
  const html = useMemo(
    () => lessonPage(lesson, lang, speech => (clipFile(speech) === undefined ? undefined : 'wait')),
    [lesson],
  );

  useEffect(() => {
    isOpen.current = true;
    const listener = BackHandler.addEventListener('hardwareBackPress', () => {
      onLeave();
      return true;
    });
    return () => {
      isOpen.current = false;
      listener.remove();
    };
  }, [onLeave]);

  /** The clips of the chosen language go first. */
  async function sendClips() {
    if (hasSentClips.current) return;
    hasSentClips.current = true;
    const clips = clipsOf(lesson, world).sort((a, b) => Number(b.lang === lang) - Number(a.lang === lang));
    for (const speech of clips) {
      const file = clipFile(speech);
      if (file === undefined) continue;
      if (!isOpen.current) return;
      try {
        const sound = JSON.stringify(await readClip(file));
        web.current?.injectJavaScript(`window.__clip(${JSON.stringify(speech.key)}, ${sound}); true;`);
      } catch {} // the page falls back to the device voice, then to tones
    }
  }

  return (
    <WebView<object>
      ref={web}
      source={{ html, baseUrl: `${PAGE_ADDRESS}/` }}
      originWhitelist={['*']}
      style={{ flex: 1, backgroundColor: theme.ground }}
      mediaPlaybackRequiresUserAction={false}
      allowsInlineMediaPlayback
      domStorageEnabled
      bounces={false}
      overScrollMode="never"
      textZoom={100}
      setSupportMultipleWindows={false}
      onMessage={({ nativeEvent }) => {
        const message = readMessage(nativeEvent.data);
        if (message.type === 'open') sendClips();
        if (message.type === 'leave') onLeave();
        if (message.type === 'lang') onLang(message.lang);
      }}
      onShouldStartLoadWithRequest={({ url }) => url === 'about:blank' || url.startsWith(PAGE_ADDRESS)}
    />
  );
}
