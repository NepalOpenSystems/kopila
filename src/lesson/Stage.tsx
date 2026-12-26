import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { useLanguage } from '../lib/language';
import { Yak, type Mood } from '../lib/pictures';
import { C, clamp, useScreen } from '../lib/theme';
import { RoundButton, T, type IconName } from '../lib/ui';

const PAD = 16, GAP = 6;
/** Sizes are worked out in numbers, not left to flexbox, so that phones and browsers agree. */
function useStageSize(stack?: boolean) {
  const { w, h } = useScreen();
  const yak = stack && w <= 480 ? w * 0.27 : Math.min(h * 0.25, w * 0.31);
  const footGap = clamp(8, w * 0.03, 36), panelGap = clamp(8, w * 0.02, 20);
  return { yak, footGap, panelGap, panel: Math.min(560, w - 2 * PAD - (yak * 240) / 230 - footGap) };
}
const useNextSize = () => { const { w, h } = useScreen(); return w <= 480 ? 72 : clamp(76, h * 0.14, 108); };

/** The size of one answer button when `count` of them share a row. */
export function useChoiceSize(count: number) {
  const { h } = useScreen();
  const { panel, panelGap } = useStageSize();
  return Math.min(112, h * 0.19, (panel - panelGap * (count - 1)) / count);
}

/** The part of a round below the question: things to touch, then Yak with the answer panel beside him. */
export function Stage({ field, panel, mood, stack }: { field: ReactNode; panel: ReactNode; mood: Mood; stack?: boolean }) {
  const { w, h, narrow, short } = useScreen();
  const size = useStageSize(stack);
  return (
    <>
      <View style={[styles.field, stack ? { gap: 4 } : { flexDirection: 'row', flexWrap: 'wrap', alignContent: 'center', rowGap: clamp(8, h * 0.022, 22), columnGap: clamp(10, w * 0.03, 40) }]}>{field}</View>
      <View style={[styles.foot, { minHeight: h * 0.26, gap: size.footGap, paddingBottom: Math.max(h * 0.02, 10) }]}>
        <Yak height={size.yak} mood={mood} />
        <View style={[styles.panel, { width: size.panel, gap: size.panelGap, minHeight: short ? 0 : narrow ? 150 : 104 }]}>{panel}</View>
      </View>
    </>
  );
}

export function NextButton({ label, icon = 'next', onPress }: { label: string; icon?: IconName; onPress: () => void }) {
  return <RoundButton icon={icon} label={label} size={useNextSize()} onPress={onPress} />;
}

/** The row of numerals that lights up as the child counts. On an upright phone the next button goes below it. */
export function NumberStrip({ numbers, lit, wide }: { numbers: number[]; lit: number; wide?: boolean }) {
  const { w, h, narrow } = useScreen();
  const { num } = useLanguage();
  const { panel, panelGap } = useStageSize(), next = useNextSize();
  const room = wide ? w - 2 * PAD : narrow ? panel : panel - next - panelGap;
  const fit = (inRow: number) => Math.min(76, (room - GAP * (inRow - 1)) / inRow);
  const inRow = fit(numbers.length) < 28 ? Math.ceil(numbers.length / 2) : numbers.length; // long rows split in two
  const cell = fit(inRow);
  return (
    <View style={[styles.strip, { maxWidth: inRow * (cell + GAP) }]}>
      {numbers.map(n => (
        <View key={n} style={[styles.cell, { width: cell, height: cell, borderRadius: cell * 0.24 }, n <= lit && { backgroundColor: C.gold }]}>
          <T bold size={Math.min(cell * 0.62, clamp(26, h * 0.055, 44))} line={1.4} color={n <= lit ? C.ink : C.white} allowFontScaling={false}>{num(n)}</T>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  field: { flex: 1, minHeight: 0, width: '100%', maxWidth: 840, alignSelf: 'center', alignItems: 'center', justifyContent: 'center', paddingHorizontal: PAD, paddingVertical: 8 },
  foot: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'center', paddingHorizontal: PAD },
  panel: { alignSelf: 'center', flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', alignContent: 'center', justifyContent: 'center' },
  strip: { flexDirection: 'row', flexWrap: 'wrap', gap: GAP, justifyContent: 'center' },
  cell: { backgroundColor: 'rgba(255,255,255,0.25)', alignItems: 'center', justifyContent: 'center' },
});
