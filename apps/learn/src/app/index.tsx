import type { Course } from '@kopila/core';
import { router, Stack } from 'expo-router';
import { ScrollView, StyleSheet, View } from 'react-native';
import { Guide } from '../components/Guide';
import { Scene } from '../components/Scene';
import { AppText, Icon, Pill, RoundButton } from '../components/ui';
import { courses, firstLesson, lessonsIn } from '../lib/content';
import { useLanguage } from '../lib/language';
import { clamp, useScreen } from '../lib/screen';
import { useVoiceMissing } from '../lib/speech';
import { COLORS } from '../lib/theme';

const LOWEST_WELCOME = 340;

const first = firstLesson();
const open = (id: string) => router.push(`/lesson/${id}`);

export default function Home() {
  const { lang, ui, t } = useLanguage();
  const { w, insets } = useScreen();
  const isVoiceMissing = useVoiceMissing(lang);
  const side = Math.max(w * 0.05, 16);
  const padding = {
    paddingVertical: clamp(32, w * 0.05, 64),
    paddingLeft: side + insets.left,
    paddingRight: side + insets.right,
  };
  return (
    <ScrollView style={{ backgroundColor: COLORS.hill }} contentInsetAdjustmentBehavior="never">
      <Stack.Screen options={{ title: first ? t(first.chapter.title) : '' }} />
      <Welcome />
      <View style={padding}>
        <View style={styles.wrap}>
          {isVoiceMissing && (
            <AppText size={17} color={COLORS.white} style={styles.note}>
              {ui.voice}
            </AppText>
          )}
          {courses.map(course => (
            <Chapters key={`${course.grade}-${course.subject}`} course={course} />
          ))}
        </View>
      </View>
    </ScrollView>
  );
}

/** The first screenful: the guide, and one big button that plays the first lesson. */
function Welcome() {
  const { ui, t, gradeName, toggle } = useLanguage();
  const { w, h, insets, full, short } = useScreen();
  const screen = {
    height: Math.max(full, LOWEST_WELCOME),
    paddingTop: insets.top,
    paddingLeft: insets.left,
    paddingRight: insets.right,
  };
  const heading = { paddingHorizontal: short ? 130 : 16, marginTop: short ? -48 : clamp(8, h * 0.02, 32) };
  return (
    <View style={[styles.welcome, screen]}>
      <Scene />
      <Pill onPress={toggle} style={styles.language}>
        <AppText bold size={17}>
          {ui.otherLanguage}
        </AppText>
      </Pill>
      {first && (
        <>
          <View style={[{ pointerEvents: 'none' }, heading]}>
            <AppText
              bold
              accessibilityRole="header"
              size={short ? 38 : clamp(42, w * 0.08, 76)}
              line={1.3}
              style={styles.center}
            >
              {t(first.title)}
            </AppText>
            <AppText size={clamp(18, w * 0.026, 23)} style={styles.center}>
              {gradeName(first.course.grade)} {t(first.course.title)}: {t(first.chapter.title)}
            </AppText>
          </View>
          <View style={[styles.foot, { gap: clamp(8, w * 0.04, 48), paddingBottom: h * 0.03 + insets.bottom }]}>
            <Guide height={Math.min(h * 0.46, w * 0.74)} />
            <RoundButton
              icon="play"
              label={ui.play}
              size={clamp(104, h * 0.2, 160)}
              onPress={() => open(first.id)}
              style={{ marginBottom: h * (short ? 0.02 : 0.05) }}
            />
          </View>
        </>
      )}
    </View>
  );
}

/** A course's chapters in one, two or three columns, with a button for each lesson. */
function Chapters({ course }: { course: Course }) {
  const { ui, t, gradeName } = useLanguage();
  const { w } = useScreen();
  const count = w >= 1000 ? 3 : w >= 680 ? 2 : 1;
  const each = Math.ceil(course.chapters.length / count);
  const columns = Array.from({ length: count }, (_, i) => course.chapters.slice(i * each, (i + 1) * each));
  return (
    <View>
      <AppText bold accessibilityRole="header" size={clamp(30, w * 0.05, 42)} line={1.35} color={COLORS.white}>
        {gradeName(course.grade)} {t(course.title)}
      </AppText>
      {course.status !== 'official' && (
        <AppText size={17} color={COLORS.white} style={styles.note}>
          {ui.note}
        </AppText>
      )}
      <View style={styles.columns}>
        {columns.map((chapters, i) => (
          <View key={i} style={{ flex: 1 }}>
            {chapters.map(chapter => (
              <View key={chapter.id} style={{ paddingBottom: 26 }}>
                <AppText bold accessibilityRole="header" aria-level={3} size={23} line={1.4} color={COLORS.sun}>
                  {t(chapter.title)}
                </AppText>
                {lessonsIn(chapter).map(lesson => (
                  <View key={lesson.id} style={styles.lesson}>
                    <Pill onPress={() => open(lesson.id)} style={{ paddingLeft: 14 }}>
                      <Icon name="play" size={22} color={COLORS.red} />
                      <AppText bold size={17} style={{ flexShrink: 1 }}>
                        {t(lesson.title)}
                      </AppText>
                    </Pill>
                  </View>
                ))}
                {chapter.topics.map(topic => (
                  <AppText key={topic.id} size={17} color={COLORS.white} style={{ paddingVertical: 5 }}>
                    {t(topic.title)}
                  </AppText>
                ))}
              </View>
            ))}
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  welcome: { overflow: 'hidden' },
  language: { alignSelf: 'flex-end', marginTop: 16, marginRight: 16 },
  center: { textAlign: 'center' },
  foot: {
    marginTop: 'auto',
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  wrap: { width: '100%', maxWidth: 1160, alignSelf: 'center' },
  note: { maxWidth: 620, marginBottom: 12 },
  columns: { flexDirection: 'row', gap: 36, marginTop: 16 },
  lesson: { paddingVertical: 5, alignItems: 'flex-start' },
});
