import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useCallback } from 'react';
import { View } from 'react-native';
import theme from '../../../content/theme.json';
import { PageLesson } from '../../lesson/PageLesson';
import { LessonPlayer } from '../../lesson/LessonPlayer';
import { getLesson, getSample } from '../../lib/content';
import { useLanguage } from '../../lib/language';
import { C, useScreen } from '../../lib/theme';
import { RoundButton, T } from '../../lib/ui';

const goHome = () => (router.canGoBack() ? router.back() : router.replace('/'));

export default function LessonPage() {
  const { id } = useLocalSearchParams<{ id: string[] }>();
  const { t, ui, lang, setLang } = useLanguage();
  const { insets } = useScreen();
  const leave = useCallback(goHome, []);
  const key = [id].flat().join('/'), lesson = getLesson(key), sample = getSample(key);
  if (lesson) return (
    <View style={{ flex: 1, backgroundColor: theme.bar, paddingTop: insets.top, paddingBottom: insets.bottom, paddingLeft: insets.left, paddingRight: insets.right }}>
      <Stack.Screen options={{ title: t(lesson.title) }} />
      <PageLesson key={key} lesson={lesson} lang={lang} onLeave={leave} onLang={setLang} />
    </View>
  );
  if (sample) return (
    <>
      <Stack.Screen options={{ title: t(sample.title) }} />
      <LessonPlayer lesson={sample} onHome={goHome} />
    </>
  );
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 20, padding: 24, backgroundColor: C.hill }}>
      <T bold size={26} color={C.white} style={{ textAlign: 'center' }}>{ui.missing}</T>
      <RoundButton kind="white" icon="home" label={ui.home} size={72} onPress={goHome} />
    </View>
  );
}
