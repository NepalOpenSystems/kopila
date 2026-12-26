// Where everything in the doko scene belongs, worked out afresh for every screen size.
import type { YardView } from '../scene/svg.ts';
import { WIDE } from '../config.ts';

/** Somewhere to hang the basket: the middle of its foot, and its size. */
export type BasketPlace = { x: number; y: number; size: number };

/** Sizes are in pixels. `u` is the scene's unit: 1px on a phone of 360 by 640. */
export type DokoView = YardView & {
  /** The size of the basket: one unit of its drawing, in pixels. */
  dokoUnit: number;
  /** The width of the scene. On a wide screen the number cards stand beside it. */
  sceneW: number;
  panelW: number;
  bar: number;
  captionH: number;
  wallH: number;
  wallY: number;

  /** The middle of the scene, where the basket is, and where the guide stands. The camera moves these three. */
  middle: number;
  dokoX: number;
  guideX: number;
  /** How far the camera has slid from its place beside the cards. */
  pan: number;
  /** How much wider than the window the yard is drawn, so that it can slide. */
  spare: number;

  /** The basket's foot on the ground, and its top when it is down and when it is lifted. */
  dokoY: number;
  dokoTop: number;
  dokoTopLifted: number;
  liftedSize: number;
  liftedRimY: number;
  /** How far a finger pulls to lift the basket all the way. */
  travel: number;

  /** The line on which groups stand while they wait, and the lower one when there are no cards. */
  frontY: number;
  lowFrontY: number;
  /** The lit row where everyone is counted. */
  litY: number;
  thingSize: number;
  touchSize: number;
  groupX: number;
  groupStepX: number;
  groupStepY: number;

  guideH: number;
  /** The first picture: the basket beside the guide. */
  greeting: BasketPlace;
  /** The last picture: a lower, wider yard with the sun in it. */
  end: YardView['end'] & { guideX: number; guideH: number; henX: number; henW: number; doko: BasketPlace };
};

const clamp = (n: number, low: number, high: number) => Math.max(low, Math.min(high, n));

export function layOut(w: number, h: number): DokoView {
  const wide = w / h > WIDE.ratio && w >= WIDE.minWidth;
  const frame = wide ? wideFrame(w, h) : tallFrame(w, h);
  const { u, sceneW, bar, frontY } = frame;
  const dokoUnit = u * 1.06;
  const middle = sceneW / 2;
  const dokoX = middle + (wide ? 8 : 14) * u;
  const thingSize = 74 * u;

  // The basket: where it stands, and how far it may rise without covering the bar.
  const ground = bar + 40 * u + 173 * dokoUnit;
  const dokoY = ground + Math.max(0, frontY - ground - 124 * u) * 0.5;
  const dokoTop = dokoY - 192 * dokoUnit;
  const liftedSize = 0.84;
  const dokoTopLifted = bar + 9 * u - 19 * dokoUnit * liftedSize;
  const liftedRimY = dokoTopLifted + 207 * dokoUnit * liftedSize;
  const horizon = dokoY - 104 * u;

  // The count row stands well clear of the lifted basket.
  const roomBelow = Math.max(0, h - liftedRimY - 292 * u);
  const litY = wide ? frontY - 38 * u : liftedRimY + 136 * u + roomBelow * 0.34;

  const groupStepX = Math.max(74 * u, 65);
  const guideH = Math.min(horizon + 24 * u - bar - 10 * u, 218 * u);
  const guideX = wide ? Math.max(2, dokoX - 128 * dokoUnit - guideH * 0.42) : 2 * u;
  const tapX = wide ? dokoX + 262 * u : 0;
  const wallY = h - frame.wallH;

  return {
    ...frame,
    w,
    h,
    wide,
    dokoUnit,
    middle,
    dokoX,
    guideX,
    pan: 0,
    spare: wide ? Math.ceil(w / 2 - middle) + 2 : 0,
    eave: bar,
    dokoY,
    dokoTop,
    dokoTopLifted,
    liftedSize,
    liftedRimY,
    travel: dokoTop + 205 * dokoUnit - liftedRimY,
    horizon,
    litY,
    thingSize,
    touchSize: Math.max(thingSize, 64),
    groupStepX,
    groupStepY: 63 * u,
    groupX: wide ? Math.min(sceneW / 2 - groupStepX / 2 - 46 * u, 184 * u) : w / 2 - 90 * u,
    guideH,
    doorX: wide ? dokoX + 138 * u : w - 72 * u,
    tapX: tapX > w - 30 ? 0 : tapX,
    wash: wide ? guideX - 126 * u : 0,
    wallY,
    greeting: { x: wide ? w * 0.39 : w * 0.665, y: wallY - (wide ? 20 : 30) * u, size: 1 },
    end: lastPicture({ w, h, wide, u, bar, dokoX }),
  };
}

type Frame = Pick<DokoView, 'u' | 'sceneW' | 'panelW' | 'bar' | 'captionH' | 'frontY' | 'lowFrontY' | 'wallH'>;

function wideFrame(w: number, h: number): Frame {
  const panelW = clamp(w * 0.33, 230, 470);
  const sceneW = w - panelW;
  const u = Math.min(sceneW / 430, h / 500, 2.1);
  const captionH = 46 * u;
  const frontY = h - captionH - 18 * u;
  return {
    u,
    sceneW,
    panelW,
    captionH,
    frontY,
    bar: clamp(44 * u, 48, 76),
    lowFrontY: frontY,
    wallH: Math.max(156 * u, 134),
  };
}

function tallFrame(w: number, h: number): Frame {
  const u = Math.min(w / 360, h / 640, 1.7);
  return {
    u,
    sceneW: w,
    panelW: 0,
    bar: 56 * Math.min(u, 1.35),
    captionH: 40 * u,
    frontY: h - 230 * u,
    lowFrontY: h - 128 * u,
    wallH: 246 * u,
  };
}

function lastPicture({
  w,
  h,
  wide,
  u,
  bar,
  dokoX,
}: Pick<DokoView, 'w' | 'h' | 'wide' | 'u' | 'bar' | 'dokoX'>): DokoView['end'] {
  const hen = wide ? h * 0.735 : 366 * u + Math.max(0, h - 640 * u) * 0.42;
  const horizon = hen - (wide ? 132 : 116) * u;
  return {
    hen,
    horizon,
    sun: wide ? w * 0.72 : w * 0.8,
    guideH: Math.min((wide ? 262 : 226) * u, hen - 14 * u - bar - 8 * u),
    guideX: wide ? dokoX - 214 * u : -6 * u,
    henW: (wide ? 222 : 204) * u,
    henX: wide ? dokoX + 34 * u : w * 0.65,
    doko: {
      x: wide ? dokoX + 214 * u : w * 0.415,
      y: horizon + (wide ? 26 : 13) * u,
      size: wide ? 0.56 : 0.3,
    },
  };
}
