import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { AppText, RoundButton, type IconName } from '../components/ui';
import { Yak, type Mood } from '../components/Yak';
import { useLanguage } from '../lib/language';
import { clamp, useScreen } from '../lib/screen';
import { COLORS } from '../lib/theme';
import { EDGE, useNextSize, useStageSize } from './sizes';

const GAP = 6;
const LARGEST_CELL = 76;
const SMALLEST_CELL = 28;

type StageProps = {
  /** The things to touch. */
  field: ReactNode;
  /** The answers, beside the yak. */
  panel: ReactNode;
  mood: Mood;
  /** Puts what is in the field one below the other. */
  stack?: boolean;
};

/** The part of a round below the question. */
export function Stage({ field, panel, mood, stack }: StageProps) {
  const { w, h, narrow, short } = useScreen();
  const size = useStageSize(stack);
  const spread = { rowGap: clamp(8, h * 0.022, 22), columnGap: clamp(10, w * 0.03, 40) };
  const panelHeight = short ? 0 : narrow ? 150 : 104;
  return (
    <>
      <View style={[styles.field, stack ? { gap: 4 } : [styles.spread, spread]]}>{field}</View>
      <View style={[styles.foot, { minHeight: h * 0.26, gap: size.footGap, paddingBottom: Math.max(h * 0.02, 10) }]}>
        <Yak height={size.yak} mood={mood} />
        <View style={[styles.panel, { width: size.panel, gap: size.panelGap, minHeight: panelHeight }]}>{panel}</View>
      </View>
    </>
  );
}

type NextButtonProps = { label: string; icon?: IconName; onPress: () => void };

export function NextButton({ label, icon = 'next', onPress }: NextButtonProps) {
  return <RoundButton icon={icon} label={label} size={useNextSize()} onPress={onPress} />;
}

type NumberStripProps = { numbers: number[]; lit: number; wide?: boolean };

/** The row of numerals that lights up as the child counts. On an upright phone the next button goes below it. */
export function NumberStrip({ numbers, lit, wide }: NumberStripProps) {
  const { w, h, narrow } = useScreen();
  const { num } = useLanguage();
  const { panel, panelGap } = useStageSize();
  const next = useNextSize();
  const room = wide ? w - 2 * EDGE : narrow ? panel : panel - next - panelGap;
  const cellFor = (inRow: number) => Math.min(LARGEST_CELL, (room - GAP * (inRow - 1)) / inRow);
  const isLong = cellFor(numbers.length) < SMALLEST_CELL;
  const inRow = isLong ? Math.ceil(numbers.length / 2) : numbers.length;
  const cell = cellFor(inRow);
  const square = { width: cell, height: cell, borderRadius: cell * 0.24 };
  return (
    <View style={[styles.strip, { maxWidth: inRow * (cell + GAP) }]}>
      {numbers.map(n => (
        <View key={n} style={[styles.cell, square, n <= lit && styles.lit]}>
          <AppText
            bold
            size={Math.min(cell * 0.62, clamp(26, h * 0.055, 44))}
            line={1.4}
            color={n <= lit ? COLORS.ink : COLORS.white}
            allowFontScaling={false}
          >
            {num(n)}
          </AppText>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  field: {
    flex: 1,
    minHeight: 0,
    width: '100%',
    maxWidth: 840,
    alignSelf: 'center',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: EDGE,
    paddingVertical: 8,
  },
  spread: { flexDirection: 'row', flexWrap: 'wrap', alignContent: 'center' },
  foot: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'center', paddingHorizontal: EDGE },
  panel: {
    alignSelf: 'center',
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    alignContent: 'center',
    justifyContent: 'center',
  },
  strip: { flexDirection: 'row', flexWrap: 'wrap', gap: GAP, justifyContent: 'center' },
  cell: { backgroundColor: 'rgba(255,255,255,0.25)', alignItems: 'center', justifyContent: 'center' },
  lit: { backgroundColor: COLORS.gold },
});
