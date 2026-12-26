import { theme } from '@kopila/content/bundled';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useCallback } from 'react';
import { StyleSheet, View } from 'react-native';
import { AppText, RoundButton } from '../../components/ui';
import { PageLesson } from '../../lesson/PageLesson';
import { getLesson, getSample } from '../../lib/content';
import { useLanguage } from '../../lib/language';
import { useScreen } from '../../lib/screen';
import { COLORS } from '../../lib/theme';
import { SamplePlayer } from '../../sample/SamplePlayer';

const goHome = () => (router.canGoBack() ? router.back() : router.replace('/'));

export default function LessonPage() {
  const { id } = useLocalSearchParams<{ id: string[] }>();
  const { t, lang, setLang } = useLanguage();
  const { insets } = useScreen();
  const leave = useCallback(goHome, []);
  const key = [id].flat().join('/');

  const lesson = getLesson(key);
  if (lesson) {
    const padding = {
      paddingTop: insets.top,
      paddingBottom: insets.bottom,
      paddingLeft: insets.left,
      paddingRight: insets.right,
    };
    return (
      <View style={[styles.lesson, padding]}>
        <Stack.Screen options={{ title: t(lesson.title) }} />
        <PageLesson key={key} lesson={lesson} lang={lang} onLeave={leave} onLang={setLang} />
      </View>
    );
  }

  const sample = getSample(key);
  if (sample) {
    return (
      <>
        <Stack.Screen options={{ title: t(sample.title) }} />
        <SamplePlayer lesson={sample} onHome={goHome} />
      </>
    );
  }
  return <Missing />;
}

function Missing() {
  const { ui } = useLanguage();
  return (
    <View style={styles.missing}>
      <AppText bold size={26} color={COLORS.white} style={{ textAlign: 'center' }}>
        {ui.missing}
      </AppText>
      <RoundButton kind="quiet" icon="home" label={ui.home} size={72} onPress={goHome} />
    </View>
  );
}

const styles = StyleSheet.create({
  lesson: { flex: 1, backgroundColor: theme.bar },
  missing: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 20,
    padding: 24,
    backgroundColor: COLORS.hill,
  },
});
