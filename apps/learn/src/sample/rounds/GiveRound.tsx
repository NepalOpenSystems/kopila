import { useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { AppText } from '../../components/ui';
import type { Mood } from '../../components/Yak';
import { useLanguage } from '../../lib/language';
import { clamp, useScreen } from '../../lib/screen';
import { speak } from '../../lib/speech';
import { COLORS } from '../../lib/theme';
import { playTone, type Tone } from '../../lib/tones';
import { useHint, useLater } from '../hooks';
import { Item } from '../Item';
import { EDGE } from '../sizes';
import { NextButton, Stage } from '../Stage';
import { upTo, type RoundProps } from './round';

const MOST_ON_PLATE = 6;
const GAP = 4;
const BITE_TIME = 300;

type Step = 'giving' | 'eating' | 'won';
const MOODS: Record<Step, Mood> = { giving: 'calm', eating: 'eating', won: 'happy' };

/** Six in a row must fit on the plate. */
function useGiftSize(): number {
  const { w, h } = useScreen();
  return Math.min(((w - 2 * EDGE) * 0.86) / MOST_ON_PLATE - GAP, h * 0.13, 96);
}

/** Put the right number of things on the yak's plate. */
export function GiveRound({ round, ask, show, win, next }: RoundProps<'give'>) {
  const { ui, num, word, lang, written, spoken } = useLanguage();
  const { h, short } = useScreen();
  const size = useGiftSize();
  const later = useLater();
  const onPlate = useRef<number[]>([]); // a ref, so that two fingers at once both count
  const [plate, setPlate] = useState<number[]>([]);
  const [moved, setMoved] = useState(-1);
  const [step, setStep] = useState<Step>('giving');
  const [eaten, setEaten] = useState(0);
  const tray = upTo(round.tray).filter(i => !plate.includes(i));
  const { hintFor } = useHint(step === 'giving' && plate.length < round.n ? tray[0] : null, plate);

  const move = (item: number) => {
    if (step !== 'giving') return;
    const before = onPlate.current;
    onPlate.current = before.includes(item) ? before.filter(other => other !== item) : [...before, item];
    const n = onPlate.current.length;
    setPlate(onPlate.current);
    setMoved(item);
    show(written(round.say, round.n), spoken(round.say, round.n));
    if (n) playTone(n as Tone);
    speak(word(n), lang);
  };

  const finish = () => {
    const n = plate.length;
    if (n !== round.n) {
      playTone('retry');
      const help = n < round.n ? ui.more : ui.less;
      ask(help, `${help} ${spoken(round.say, round.n)}`);
      return;
    }
    setStep('eating');
    for (let bite = 1; bite <= n; bite++) {
      later(() => {
        setEaten(bite);
        playTone(bite as Tone);
      }, BITE_TIME * bite);
    }
    later(
      () => {
        setStep('won');
        win(n);
      },
      BITE_TIME * (n + 2),
    );
  };

  const gift = (item: number, isHidden = false) => (
    <Item
      key={item}
      kind={round.item}
      index={item}
      size={size}
      onPress={() => move(item)}
      hint={hintFor(item)}
      hasArrived={moved === item}
      isHidden={isHidden}
    />
  );
  const rounded = { borderRadius: size * 2 };
  return (
    <Stage
      stack
      mood={MOODS[step]}
      field={
        <>
          <View style={[styles.tray, { minHeight: size }]}>{tray.map(item => gift(item))}</View>
          <View style={[styles.plate, rounded, { height: size * (short ? 1.35 : 2) }]}>
            <View style={[styles.plateInside, rounded]} />
            {plate.map((item, at) => gift(item, at < eaten))}
          </View>
        </>
      }
      panel={
        <>
          <View style={styles.wanted}>
            <AppText bold size={clamp(34, h * 0.07, 60)} line={1.3} allowFontScaling={false}>
              {num(round.n)}
            </AppText>
            <View style={styles.dots}>
              {upTo(round.n).map(i => (
                <View key={i} style={styles.dot} />
              ))}
            </View>
          </View>
          {step === 'giving' && <NextButton icon="done" label={ui.done} onPress={finish} />}
          {step === 'won' && <NextButton label={ui.next} onPress={next} />}
        </>
      }
    />
  );
}

const styles = StyleSheet.create({
  tray: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: GAP },
  plate: {
    width: '100%',
    maxWidth: 560,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: GAP,
    backgroundColor: COLORS.plate,
    borderWidth: 2,
    borderColor: COLORS.plateEdge,
  },
  plateInside: {
    position: 'absolute',
    top: '11%',
    bottom: '11%',
    left: '6%',
    right: '6%',
    backgroundColor: COLORS.plateInside,
  },
  wanted: {
    backgroundColor: COLORS.white,
    borderRadius: 22,
    paddingHorizontal: 18,
    paddingTop: 2,
    paddingBottom: 12,
    alignItems: 'center',
  },
  dots: { flexDirection: 'row', gap: 4 },
  dot: { width: 10, height: 10, borderRadius: 5, backgroundColor: COLORS.red },
});
