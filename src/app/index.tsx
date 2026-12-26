import { router, Stack } from 'expo-router';
import { ScrollView, StyleSheet, View } from 'react-native';
import { courses, firstLesson, lessonsIn, type Course } from '../lib/content';
import { useLanguage } from '../lib/language';
import { Guide, Scene } from '../lib/pictures';
import { useVoiceMissing } from '../lib/sound';
import { C, clamp, useScreen } from '../lib/theme';
import { Icon, Pill, RoundButton, T } from '../lib/ui';

const first = firstLesson();
const open = (id: string) => router.push(`/lesson/${id}`);

export default function Home() {
  const { lang, ui, t, num, toggle } = useLanguage();
  const { w, h, insets, full, short } = useScreen();
  const voiceMissing = useVoiceMissing(lang);
  return (
    <ScrollView style={{ backgroundColor: C.hill }} contentInsetAdjustmentBehavior="never">
      <Stack.Screen options={{ title: first ? t(first.chapter.title) : '' }} />
      <View style={{ height: Math.max(full, 340), overflow: 'hidden', paddingTop: insets.top, paddingLeft: insets.left, paddingRight: insets.right }}>
        <Scene />
        <Pill onPress={toggle} style={{ alignSelf: 'flex-end', marginTop: 16, marginRight: 16 }}><T bold size={17}>{ui.other}</T></Pill>
        {first && <>
          <View style={{ pointerEvents: 'none', paddingHorizontal: short ? 130 : 16, marginTop: short ? -48 : clamp(8, h * 0.02, 32) }}>
            <T bold accessibilityRole="header" size={short ? 38 : clamp(42, w * 0.08, 76)} line={1.3} style={styles.center}>{t(first.title)}</T>
            <T size={clamp(18, w * 0.026, 23)} style={styles.center}>{ui.grade(num(first.course.grade))} {t(first.course.title)}: {t(first.chapter.title)}</T>
          </View>
          <View style={[styles.foot, { gap: clamp(8, w * 0.04, 48), paddingBottom: h * 0.03 + insets.bottom }]}>
            <Guide height={Math.min(h * 0.46, w * 0.74)} />
            <RoundButton icon="play" label={ui.play} size={clamp(104, h * 0.2, 160)} onPress={() => open(first.id)} style={{ marginBottom: h * (short ? 0.02 : 0.05) }} />
          </View>
        </>}
      </View>
      <View style={{ paddingVertical: clamp(32, w * 0.05, 64), paddingLeft: Math.max(w * 0.05, 16) + insets.left, paddingRight: Math.max(w * 0.05, 16) + insets.right }}>
        <View style={styles.wrap}>
          {voiceMissing && <T size={17} color={C.white} style={styles.note}>{ui.voice}</T>}
          {courses.map(c => <Chapters key={`${c.grade}-${c.subject}`} course={c} />)}
        </View>
      </View>
    </ScrollView>
  );
}

function Chapters({ course }: { course: Course }) {
  const { ui, t, num } = useLanguage();
  const { w } = useScreen();
  const count = w >= 1000 ? 3 : w >= 680 ? 2 : 1, each = Math.ceil(course.chapters.length / count);
  const columns = Array.from({ length: count }, (_, i) => course.chapters.slice(i * each, (i + 1) * each));
  return (
    <View>
      <T bold accessibilityRole="header" size={clamp(30, w * 0.05, 42)} line={1.35} color={C.white}>{ui.grade(num(course.grade))} {t(course.title)}</T>
      {course.status !== 'official' && <T size={17} color={C.white} style={styles.note}>{ui.note}</T>}
      <View style={{ flexDirection: 'row', gap: 36, marginTop: 16 }}>
        {columns.map((chapters, i) => (
          <View key={i} style={{ flex: 1 }}>
            {chapters.map(chapter => (
              <View key={chapter.id} style={{ paddingBottom: 26 }}>
                <T bold accessibilityRole="header" aria-level={3} size={23} line={1.4} color={C.sun}>{t(chapter.title)}</T>
                {lessonsIn(chapter).map(l => (
                  <View key={l.id} style={{ paddingVertical: 5, alignItems: 'flex-start' }}>
                    <Pill onPress={() => open(l.id)} style={{ paddingLeft: 14 }}><Icon name="play" size={22} color={C.red} /><T bold size={17} style={{ flexShrink: 1 }}>{t(l.title)}</T></Pill>
                  </View>
                ))}
                {chapter.topics.map(topic => <T key={topic.id} size={17} color={C.white} style={{ paddingVertical: 5 }}>{t(topic.title)}</T>)}
              </View>
            ))}
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  center: { textAlign: 'center' },
  foot: { marginTop: 'auto', flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'center', paddingHorizontal: 16 },
  wrap: { width: '100%', maxWidth: 1160, alignSelf: 'center' },
  note: { maxWidth: 620, marginBottom: 12 },
});
