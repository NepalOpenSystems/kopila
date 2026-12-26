// Plays the earlier, simpler lessons in packages/content/samples.
import type { Sample } from '@kopila/core';
import { useEffect, useRef, useState, type ComponentRef, type ReactNode } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { Petals } from '../components/Petals';
import { Scene } from '../components/Scene';
import { AppText, RoundButton } from '../components/ui';
import { useLanguage } from '../lib/language';
import { clamp, useScreen } from '../lib/screen';
import { hush, speak } from '../lib/speech';
import { COLORS } from '../lib/theme';
import { playTone } from '../lib/tones';
import { useLater } from './hooks';
import { ROUNDS } from './rounds';
import { NextButton, NumberStrip, Stage } from './Stage';

/** Lets the cheer finish before the praise is spoken. */
const PRAISE_AFTER = 650;

type Say = { written: string; spoken: string };
type SampleProps = { lesson: Sample; onHome: () => void };

export function SamplePlayer({ lesson, onHome }: SampleProps) {
  const { insets, full } = useScreen();
  const [turn, setTurn] = useState({ index: 0, play: 0 });
  useEffect(() => hush, []);
  const isOver = turn.index >= lesson.rounds.length;
  const key = `${turn.play}-${turn.index}`; // a new key gives each round a clean start
  const padding = {
    paddingTop: insets.top,
    paddingBottom: insets.bottom,
    paddingLeft: insets.left,
    paddingRight: insets.right,
  };
  return (
    <View style={styles.screen}>
      <Scene />
      {isOver && <Petals key={`petals-${key}`} height={full} />}
      <View style={[{ flex: 1 }, padding]}>
        {isOver ? (
          <Finish key={key} lesson={lesson} onHome={onHome} again={() => setTurn({ index: 0, play: turn.play + 1 })} />
        ) : (
          <RoundScreen
            key={key}
            lesson={lesson}
            index={turn.index}
            onHome={onHome}
            next={() => setTurn({ ...turn, index: turn.index + 1 })}
          />
        )}
      </View>
    </View>
  );
}

function RoundScreen({ lesson, index, onHome, next }: SampleProps & { index: number; next: () => void }) {
  const { lang, ui, num, word, written, spoken } = useLanguage();
  const later = useLater();
  const round = lesson.rounds[index];
  const [say, setSay] = useState<Say>({ written: written(round.say, round.n), spoken: spoken(round.say, round.n) });
  const [isWon, setWon] = useState(false);
  useEffect(() => void speak(say.spoken, lang), []);

  const show = (text: string, aloud = text) => setSay({ written: text, spoken: aloud });
  const ask = (text: string, aloud = text) => {
    show(text, aloud);
    speak(aloud, lang);
  };
  const win = (n: number) => {
    const praise = `${word(n)}! ${ui.good}`;
    setWon(true);
    show(`${num(n)}! ${ui.good}`, praise);
    playTone('cheer');
    later(() => speak(praise, lang), PRAISE_AFTER);
  };
  const Round = ROUNDS[round.type];
  return (
    <Frame lesson={lesson} at={index} done={index + (isWon ? 1 : 0)} say={say} onHome={onHome}>
      <Round round={round} lesson={lesson} ask={ask} show={show} win={win} next={next} />
    </Frame>
  );
}

function Finish({ lesson, onHome, again }: SampleProps & { again: () => void }) {
  const { lang, ui, t } = useLanguage();
  const text = t(lesson.end);
  const rounds = lesson.rounds.length;
  useEffect(() => {
    playTone('finish');
    speak(text, lang);
  }, []);
  return (
    <Frame lesson={lesson} at={rounds} done={rounds} say={{ written: text, spoken: text }} onHome={onHome}>
      <Stage
        mood="happy"
        field={<NumberStrip wide numbers={lesson.numbers} lit={Math.max(...lesson.numbers)} />}
        panel={<NextButton icon="play" label={ui.again} onPress={again} />}
      />
    </Frame>
  );
}

type FrameProps = SampleProps & {
  /** The round being played, from 0. */
  at: number;
  /** How many rounds are finished. */
  done: number;
  say: Say;
  children: ReactNode;
};

/** The home and sound buttons, a bead for each round, and the question. */
function Frame({ lesson, at, done, say, onHome, children }: FrameProps) {
  const { lang, ui, stepName } = useLanguage();
  const { w, h, short } = useScreen();
  const question = useRef<ComponentRef<typeof View>>(null);
  const total = lesson.rounds.length;
  const button = short ? 46 : 54;
  // On the web the old button has just gone, so a keyboard or screen reader starts again from the question.
  useEffect(() => {
    if (Platform.OS === 'web') (question.current as unknown as HTMLElement | null)?.focus({ preventScroll: true });
  }, []);
  return (
    <>
      <View style={[styles.head, { paddingTop: short ? 6 : 12 }]}>
        <RoundButton kind="quiet" icon="home" label={ui.home} size={button} onPress={onHome} />
        <View
          accessible
          accessibilityRole="progressbar"
          accessibilityLabel={stepName(Math.min(at + 1, total), total)}
          style={[styles.trail, { gap: clamp(5, w * 0.015, 14) }]}
        >
          {lesson.rounds.map((_, i) => (
            <View key={i} style={[styles.bead, i < done ? styles.finished : i === at && styles.now]} />
          ))}
        </View>
        <RoundButton kind="quiet" icon="hear" label={ui.hear} size={button} onPress={() => speak(say.spoken, lang)} />
      </View>
      <View ref={question} tabIndex={-1} style={[styles.question, short && styles.questionBetweenButtons]}>
        <AppText
          accessibilityLiveRegion="polite"
          bold
          size={short ? 24 : clamp(26, h * 0.05, 42)}
          line={1.35}
          style={{ textAlign: 'center' }}
        >
          {say.written}
        </AppText>
      </View>
      {children}
    </>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.hill, overflow: 'hidden' },
  head: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 16 },
  trail: { flex: 1, flexDirection: 'row', justifyContent: 'center' },
  bead: { width: 20, height: 20, borderRadius: 10, backgroundColor: 'rgba(255,255,255,0.65)' },
  finished: { backgroundColor: COLORS.gold },
  now: { backgroundColor: COLORS.white, boxShadow: `0 0 0 4px ${COLORS.red}` },
  question: { marginTop: 8, marginHorizontal: 16, outlineWidth: 0 },
  questionBetweenButtons: { marginTop: -8, marginHorizontal: 76 },
});
