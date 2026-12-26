// Sizes are worked out in numbers, not left to flexbox, so that phones and browsers agree.
import { YAK_HEIGHT, YAK_WIDTH } from '../components/Yak';
import { clamp, useScreen } from '../lib/screen';

export const EDGE = 16;
const PHONE = 480;
const WIDEST_PANEL = 560;

/** The yak, and the answer panel beside it. `stack` leaves more room above them. */
export function useStageSize(stack?: boolean) {
  const { w, h } = useScreen();
  const yak = stack && w <= PHONE ? w * 0.27 : Math.min(h * 0.25, w * 0.31);
  const footGap = clamp(8, w * 0.03, 36);
  const panelGap = clamp(8, w * 0.02, 20);
  const beside = w - 2 * EDGE - (yak * YAK_WIDTH) / YAK_HEIGHT - footGap;
  return { yak, footGap, panelGap, panel: Math.min(WIDEST_PANEL, beside) };
}

export function useNextSize(): number {
  const { w, h } = useScreen();
  return w <= PHONE ? 72 : clamp(76, h * 0.14, 108);
}

/** The size of one answer button when `count` of them share a row. */
export function useChoiceSize(count: number): number {
  const { h } = useScreen();
  const { panel, panelGap } = useStageSize();
  return Math.min(112, h * 0.19, (panel - panelGap * (count - 1)) / count);
}

export function useItemSize(): number {
  const { w, h } = useScreen();
  return Math.min(w * 0.25, h * 0.2, 150);
}
