// Where everything is on a screen of this size: one yard, recomposed for tall and wide screens.
import { WIDE } from '../config.ts';
import type { YardView } from '../scene/svg.ts';

export type StepsView = YardView & {
  /** The height of the top bar. */
  bar: number;
  /** On a wide screen, the width of the cards beside the board. */
  panelW: number;
  /** The height of the caption. */
  captionH: number;
  /** The low wall in front, on the first screen. */
  wallH: number;
  wallY: number;
};

const between = (least: number, n: number, most: number) => Math.max(least, Math.min(most, n));

export function layOut(w: number, h: number): StepsView {
  const wide = w / h > WIDE.ratio && w >= WIDE.minWidth;
  const u = wide ? Math.min(w / 640, h / 500, 1.8) : Math.min(w / 360, h / 640, 1.6);
  const bar = wide ? between(48, 46 * u, 76) : 56 * Math.min(u, 1.3);
  const wallH = wide ? Math.max(156 * u, 134) : 246 * u;
  const below = (part: number) => bar + (h - bar) * part;
  return {
    w,
    h,
    wide,
    u,
    bar,
    eave: bar,
    panelW: wide ? between(210, w * 0.32, 420) : 0,
    captionH: (wide ? 124 : 128) * u,
    wallH,
    wallY: h - wallH,
    horizon: below(wide ? 0.3 : 0.2),
    doorX: wide ? w * 0.78 : w - 72 * u,
    wash: wide ? w * 0.36 : 0,
    tapX: wide ? w * 0.7 : 0,
    end: { horizon: below(0.36), hen: below(0.6), sun: w * 0.8 },
  };
}
