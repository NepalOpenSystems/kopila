import { useEffect, useRef, useState, type ComponentRef, type ReactNode } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import type { Sample } from '../lib/content';
import { useLanguage } from '../lib/language';
import { Petals, Scene } from '../lib/pictures';
import { hush, speak, tone } from '../lib/sound';
import { C, clamp, useScreen } from '../lib/theme';
import { RoundButton, T } from '../lib/ui';
import { useLater } from './hooks';
import { ROUNDS } from './rounds';
import { NextButton, NumberStrip, Stage } from './Stage';

type Say = { written: string; spoken: string };

export function LessonPlayer({ lesson, onHome }: { lesson: Sample; onHome: () => void }) {
  const { insets, full } = useScreen();
  const [turn, setTurn] = useState({ index: 0, play: 0 });
  useEffect(() => hush, []);
  const over = turn.index >= lesson.rounds.length;
  const key = `${turn.play}-${turn.index}`; // a new key gives each round a clean start
  return (
    <View style={styles.screen}>
      <Scene />
      {over && <Petals key={key} height={full} />}
      <View style={{ flex: 1, paddingTop: insets.top, paddingBottom: insets.bottom, paddingLeft: insets.left, paddingRight: insets.right }}>
        {over
          ? <Finish key={key} lesson={lesson} onHome={onHome} again={() => setTurn({ index: 0, play: turn.play + 1 })} />
          : <RoundScreen key={key} lesson={lesson} index={turn.index} onHome={onHome} next={() => setTurn({ ...turn, index: turn.index + 1 })} />}
      </View>
    </View>
  );
}

function RoundScreen({ lesson, index, onHome, next }: { lesson: Sample; index: number; onHome: () => void; next: () => void }) {
  const { lang, ui, num, word, written, spoken } = useLanguage();
  const later = useLater();
  const round = lesson.rounds[index];
  const [say, setSay] = useState<Say>({ written: written(round.say, round.n), spoken: spoken(round.say, round.n) });
  const [won, setWon] = useState(false);
  useEffect(() => speak(say.spoken, lang), []);

  const show = (w: string, s = w) => setSay({ written: w, spoken: s });
  const ask = (w: string, s = w) => { show(w, s); speak(s, lang); };
  const win = (n: number) => {
    const s = `${word(n)}! ${ui.good}`;
    setWon(true); show(`${num(n)}! ${ui.good}`, s);
    tone('cheer');
    later(() => speak(s, lang), 650);
  };
  const Play = ROUNDS[round.type];
  return (
    <Frame lesson={lesson} at={index} done={index + (won ? 1 : 0)} say={say} onHome={onHome}>
      <Play round={round} lesson={lesson} ask={ask} show={show} win={win} next={next} />
    </Frame>
  );
}

function Finish({ lesson, onHome, again }: { lesson: Sample; onHome: () => void; again: () => void }) {
  const { lang, ui, t } = useLanguage();
  const text = t(lesson.end);
  useEffect(() => { tone('finish'); speak(text, lang); }, []);
  return (
    <Frame lesson={lesson} at={lesson.rounds.length} done={lesson.rounds.length} say={{ written: text, spoken: text }} onHome={onHome}>
      <Stage mood="happy" field={<NumberStrip wide numbers={lesson.numbers} lit={Math.max(...lesson.numbers)} />}
        panel={<NextButton icon="play" label={ui.again} onPress={again} />} />
    </Frame>
  );
}

function Frame({ lesson, at, done, say, onHome, children }: { lesson: Sample; at: number; done: number; say: Say; onHome: () => void; children: ReactNode }) {
  const { lang, ui, num } = useLanguage();
  const { w, h, short } = useScreen();
  const question = useRef<ComponentRef<typeof View>>(null);
  const total = lesson.rounds.length, button = short ? 46 : 54;
  // On the web the old button has just gone, so a keyboard or screen reader starts again from the question.
  useEffect(() => { if (Platform.OS === 'web') (question.current as unknown as HTMLElement | null)?.focus({ preventScroll: true }); }, []);
  return (
    <>
      <View style={[styles.head, { paddingTop: short ? 6 : 12 }]}>
        <RoundButton kind="white" icon="home" label={ui.home} size={button} onPress={onHome} />
        <View accessible accessibilityRole="progressbar" accessibilityLabel={ui.step(num(Math.min(at + 1, total)), num(total))} style={[styles.trail, { gap: clamp(5, w * 0.015, 14) }]}>
          {lesson.rounds.map((_, i) => <View key={i} style={[styles.bead, i < done ? { backgroundColor: C.gold } : i === at && styles.now]} />)}
        </View>
        <RoundButton kind="white" icon="hear" label={ui.hear} size={button} onPress={() => speak(say.spoken, lang)} />
      </View>
      <View ref={question} tabIndex={-1} style={[styles.question, short && { marginTop: -8, marginHorizontal: 76 }]}>
        <T accessibilityLiveRegion="polite" bold size={short ? 24 : clamp(26, h * 0.05, 42)} line={1.35} style={{ textAlign: 'center' }}>{say.written}</T>
      </View>
      {children}
    </>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: C.hill, overflow: 'hidden' },
  head: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 16 },
  trail: { flex: 1, flexDirection: 'row', justifyContent: 'center' },
  bead: { width: 20, height: 20, borderRadius: 10, backgroundColor: 'rgba(255,255,255,0.65)' },
  now: { backgroundColor: C.white, boxShadow: `0 0 0 4px ${C.red}` },
  question: { marginTop: 8, marginHorizontal: 16, outlineWidth: 0 },
});
