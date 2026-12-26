// One component for each round type. To add a type: write its component here, list it in ROUNDS,
// add its shape to Round in lib/content.ts, and teach tools/check.js its rules.
import { useRef, useState, type ComponentType } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import type { Sample, Round } from '../lib/content';
import { useLanguage } from '../lib/language';
import { speak, tone, type Tone } from '../lib/sound';
import { C, clamp, useScreen } from '../lib/theme';
import { T } from '../lib/ui';
import { useHint, useLater } from './hooks';
import { Item } from './Item';
import { NextButton, NumberStrip, Stage, useChoiceSize } from './Stage';

export type RoundProps<R extends Round = Round> = {
  round: R; lesson: Sample;
  /** Changes the question line, and says it aloud. */
  ask: (written: string, spoken?: string) => void;
  /** Changes the question line without speaking. */
  show: (written: string, spoken?: string) => void;
  win: (n: number) => void;
  next: () => void;
};
const range = (n: number) => Array.from({ length: n }, (_, i) => i);

/** Touch each thing once and it gets the next number. Touching it again never counts it twice. */
function useCounter(total: number, onCount?: (n: number) => void) {
  const { lang, word } = useLanguage();
  const order = useRef<number[]>([]); // a ref, so that two fingers at once both count
  const [counted, setCounted] = useState<number[]>([]);
  const next = range(total).find(i => !counted.includes(i));
  const tap = (i: number) => {
    const at = order.current.indexOf(i);
    if (at >= 0) return speak(word(at + 1), lang);
    order.current = [...order.current, i];
    setCounted(order.current);
    const n = order.current.length;
    tone(n as Tone); speak(word(n), lang);
    onCount?.(n);
  };
  const reset = () => { order.current = []; setCounted([]); };
  return { counted, next, tap, reset, numberOf: (i: number) => (counted.includes(i) ? counted.indexOf(i) + 1 : undefined) };
}
const useItemSize = () => { const { w, h } = useScreen(); return Math.min(w * 0.25, h * 0.2, 150); };

function Count({ round, lesson, win, next }: RoundProps<Extract<Round, { type: 'count' }>>) {
  const { ui } = useLanguage();
  const size = useItemSize();
  const c = useCounter(round.n, n => { if (n === round.n) win(n); });
  const { hintFor } = useHint(c.next ?? null, c.counted);
  const won = c.next === undefined;
  return (
    <Stage mood={won ? 'happy' : 'calm'}
      field={range(round.n).map(i => <Item key={i} kind={round.item} index={i} size={size} onPress={() => c.tap(i)} counted={c.numberOf(i)} hint={hintFor(i)} />)}
      panel={<><NumberStrip numbers={lesson.numbers} lit={c.counted.length} />{won && <NextButton label={ui.next} onPress={next} />}</>} />
  );
}

function HowMany({ round, ask, win, next }: RoundProps<Extract<Round, { type: 'howmany' }>>) {
  const { ui, num } = useLanguage();
  const size = useItemSize(), choice = useChoiceSize(round.choices.length);
  const [wrong, setWrong] = useState<number[]>([]);
  const [won, setWon] = useState(false);
  const c = useCounter(round.n);
  const { show, hintFor } = useHint(won ? null : c.next ?? null, c.counted);
  const choose = (n: number) => {
    if (won) return;
    if (n === round.n) { setWon(true); win(n); return; }
    setWrong([...wrong, n]);
    tone('retry'); c.reset(); ask(ui.retry); show(0);
  };
  return (
    <Stage mood={won ? 'happy' : 'calm'}
      field={range(round.n).map(i => <Item key={i} kind={round.item} index={i} size={size} onPress={() => c.tap(i)} counted={c.numberOf(i)} hint={hintFor(i)} />)}
      panel={<>
        {round.choices.filter(n => !won || n === round.n).map(n => {
          const no = wrong.includes(n);
          return (
            <Pressable key={n} accessibilityRole="button" accessibilityLabel={num(n)} disabled={no} onPress={() => choose(n)}
              style={({ pressed }) => [styles.choice, { width: choice, height: choice, borderRadius: choice * 0.23 }, no && styles.no, won && styles.yes, pressed && { transform: [{ translateY: 5 }] }]}>
              <T bold size={choice * 0.62} line={1.35} allowFontScaling={false}>{num(n)}</T>
            </Pressable>
          );
        })}
        {won && <NextButton label={ui.next} onPress={next} />}
      </>} />
  );
}

function Give({ round, ask, show, win, next }: RoundProps<Extract<Round, { type: 'give' }>>) {
  const { ui, num, word, lang, written, spoken } = useLanguage();
  const { w, h, short } = useScreen();
  const later = useLater();
  const plateRef = useRef<number[]>([]);
  const [plate, setPlate] = useState<number[]>([]);
  const [moved, setMoved] = useState(-1);
  const [step, setStep] = useState<'giving' | 'eating' | 'won'>('giving');
  const [eaten, setEaten] = useState(0);
  const tray = range(round.tray).filter(i => !plate.includes(i));
  const giving = step === 'giving';
  const { hintFor } = useHint(giving && plate.length < round.n ? tray[0] : null, plate);
  const size = Math.min(((w - 32) * 0.86) / 6 - 4, h * 0.13, 96) // six in a row must fit on the plate;

  const move = (i: number) => {
    if (!giving) return;
    plateRef.current = plateRef.current.includes(i) ? plateRef.current.filter(x => x !== i) : [...plateRef.current, i];
    const n = plateRef.current.length;
    setPlate(plateRef.current); setMoved(i);
    show(written(round.say, round.n), spoken(round.say, round.n));
    if (n) tone(n as Tone);
    speak(word(n), lang);
  };
  const done = () => {
    const n = plate.length;
    if (n !== round.n) {
      tone('retry');
      const help = n < round.n ? ui.more : ui.less;
      return ask(help, `${help} ${spoken(round.say, round.n)}`);
    }
    setStep('eating');
    range(n).forEach(i => later(() => { setEaten(i + 1); tone((i + 1) as Tone); }, 300 * (i + 1)));
    later(() => { setStep('won'); win(n); }, 300 * (n + 2));
  };
  const item = (i: number, hidden = false) => <Item key={i} kind={round.item} index={i} size={size} onPress={() => move(i)} hint={hintFor(i)} arrived={moved === i} hidden={hidden} />;
  return (
    <Stage stack mood={step === 'won' ? 'happy' : step === 'eating' ? 'eating' : 'calm'}
      field={<>
        <View style={[styles.tray, { minHeight: size }]}>{tray.map(i => item(i))}</View>
        <View style={[styles.plate, { height: short ? size * 1.35 : size * 2, borderRadius: size * 2 }]}>
          <View style={[styles.plateInner, { borderRadius: size * 2 }]} />
          {plate.map((id, at) => item(id, at < eaten))}
        </View>
      </>}
      panel={<>
        <View style={styles.want}>
          <T bold size={clamp(34, h * 0.07, 60)} line={1.3} allowFontScaling={false}>{num(round.n)}</T>
          <View style={{ flexDirection: 'row', gap: 4 }}>{range(round.n).map(i => <View key={i} style={styles.dot} />)}</View>
        </View>
        {giving && <NextButton icon="done" label={ui.done} onPress={done} />}
        {step === 'won' && <NextButton label={ui.next} onPress={next} />}
      </>} />
  );
}

export const ROUNDS = { count: Count, howmany: HowMany, give: Give } as { [K in Round['type']]: ComponentType<RoundProps<any>> };

const styles = StyleSheet.create({
  choice: { backgroundColor: C.white, boxShadow: '0 7px 0 #b9c9dc', alignItems: 'center', justifyContent: 'center' },
  no: { opacity: 0.45, boxShadow: 'none' },
  yes: { backgroundColor: C.gold, boxShadow: `0 7px 0 ${C.goldDark}` },
  tray: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 4 },
  plate: { width: '100%', maxWidth: 560, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4, backgroundColor: '#d3deea', borderWidth: 2, borderColor: '#b3c3d6' },
  plateInner: { position: 'absolute', top: '11%', bottom: '11%', left: '6%', right: '6%', backgroundColor: '#f7f9fc' },
  want: { backgroundColor: C.white, borderRadius: 22, paddingHorizontal: 18, paddingTop: 2, paddingBottom: 12, alignItems: 'center' },
  dot: { width: 10, height: 10, borderRadius: 5, backgroundColor: C.red },
});
