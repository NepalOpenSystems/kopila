// The doko: a real open cane weave on a cone. Two slanting families of canes and one of rings, each passing over one
// neighbour and under the other. `view` is how we see it: +0.17 looks down on it (standing on the ground), -0.2 looks
// up into its mouth.
import { drawingKit, round, svg } from './svg.ts';

type Point = [x: number, y: number, width?: number];
type Weave = Record<string, string>;

const WIDTH = 260;
const HEIGHT = 214;
const CENTRE_X = 130;
const CONE_HEIGHT = 156;
const TOP_Y = 26;
/** How many canes slant each way, and how far round the cone each one turns. */
const CANES = 11;
const TWIST = (74 * Math.PI) / 180;
const CANE_WIDTH = 5.4;
const RING_WIDTH = 4.6;

/** A point on the cone: `turn` goes round it, and `down` goes from 0 at the closed end to 1 at the rim. */
function pointAt(turn: number, down: number, view: number): Point {
  const radius = 43 + 75 * Math.pow(down, 0.72);
  return [CENTRE_X + radius * Math.sin(turn), TOP_Y + down * CONE_HEIGHT + radius * view * Math.cos(turn)];
}

/** A flat cane along a line of points. */
function ribbon(points: Point[], width: number): string {
  const last = points.length - 1;
  if (last < 1) return '';
  const there: string[] = [];
  const back: string[] = [];
  points.forEach(([x, y, narrowing = 1], i) => {
    const next = points[Math.min(last, i + 1)];
    const before = points[Math.max(0, i - 1)];
    const dx = next[0] - before[0];
    const dy = next[1] - before[1];
    const length = Math.hypot(dx, dy) || 1;
    const half = (width * narrowing) / 2;
    there.push(`${round(x - (dy / length) * half)} ${round(y + (dx / length) * half)}`);
    back.unshift(`${round(x + (dy / length) * half)} ${round(y - (dx / length) * half)}`);
  });
  return `M${[...there, ...back].join('L')}Z`;
}

/** The parts of one slanting cane that are on the front, or on the back. */
function cane(
  start: number,
  slant: 1 | -1,
  view: number,
  isBack: boolean,
  piece?: { from: number; to: number },
): string {
  const { from, to } = piece ?? { from: 0, to: 1 };
  const steps = piece ? 3 : 16;
  let drawn = '';
  let run: Point[] = [];
  for (let i = 0; i <= steps; i++) {
    const down = from + ((to - from) * i) / steps;
    const turn = start + slant * TWIST * down;
    const facing = Math.cos(turn);
    if (isBack ? facing < 0.02 : facing > -0.02) {
      const [x, y] = pointAt(turn, down, view);
      run.push([x, y, 0.5 + 0.5 * Math.abs(facing)]);
    } else {
      drawn += ribbon(run, CANE_WIDTH);
      run = [];
    }
  }
  return drawn + ribbon(run, CANE_WIDTH);
}

function ring(down: number, view: number, isBack: boolean, width: number): string {
  const start = isBack ? Math.PI / 2 : -Math.PI / 2;
  const points: Point[] = [];
  for (let i = 0; i <= 22; i++) points.push(pointAt(start + (Math.PI * i) / 22, down, view));
  return ribbon(points, width);
}

const outline = (points: Point[]) => `M${points.map(([x, y]) => `${round(x)} ${round(y)}`).join('L')}Z`;

/** Down the left side, round the lowest rim, and up the right side. */
function silhouette(view: number): string {
  const left: Point[] = [];
  const right: Point[] = [];
  for (let k = 0; k <= 14; k++) {
    left.push(pointAt(-Math.PI / 2, k / 14, view));
    right.unshift(pointAt(Math.PI / 2, k / 14, view));
  }
  const bottom: Point[] = [];
  const top: Point[] = [];
  for (let k = 1; k < 20; k++) {
    const turn = -Math.PI / 2 + (Math.PI * k) / 20;
    const front = pointAt(turn, 1, view);
    const rear = pointAt(Math.PI - turn, 1, view);
    bottom.push(front[1] > rear[1] ? front : rear);
    const topFront = pointAt(-turn, 0, view);
    const topRear = pointAt(Math.PI + turn, 0, view);
    top.push(topFront[1] < topRear[1] ? topFront : topRear);
  }
  return outline([...left, ...bottom, ...right, ...top]);
}

/** Where the first slant passes over the second, a short piece of it is drawn again on top. */
function crossings(cane0: number, spacing: number, view: number): string {
  let patches = '';
  for (let j = 0; j < 8 && j * spacing <= 0.97; j++) {
    const down = j * spacing;
    if (Math.cos(cane0 + TWIST * down) <= 0.05) continue;
    patches += cane(cane0, 1, view, false, { from: Math.max(0, down - 0.032), to: Math.min(1, down + 0.032) });
  }
  return patches;
}

/** The binding wound round the rim. */
function binding(view: number): string {
  let stitches = '';
  for (let k = -13; k <= 13; k++) {
    const turn = ((k / 13.6) * Math.PI) / 2;
    const [x, y] = pointAt(turn, 1, view);
    const facing = Math.cos(turn);
    stitches += `M${round(x - 3 * facing - 0.6)} ${round(y - 5)}L${round(x + 3 * facing - 0.6)} ${round(y + 5)}`;
  }
  return stitches;
}

function rimHighlight(view: number): string {
  const points: Point[] = [];
  for (let i = 0; i <= 16; i++) {
    const [x, y] = pointAt(-1.45 + (2.0 * i) / 16, 1, view);
    points.push([x, y - 3.1]);
  }
  return ribbon(points, 2.2);
}

function fullCircle(down: number, view: number): string {
  const points: Point[] = [];
  for (let k = 0; k < 28; k++) points.push(pointAt((k / 28) * 2 * Math.PI, down, view));
  return outline(points);
}

const weaves = new Map<number, Weave>();

/** The path of every part of the basket, by the name in its data-part attribute. */
function weaveFor(view: number): Weave {
  const key = Math.round(view * 100);
  const known = weaves.get(key);
  if (known) return known;

  const apart = (2 * Math.PI) / CANES;
  const spacing = apart / (2 * TWIST);
  const weave: Weave = { slantA: '', slantB: '', rings: '', crossings: '', inside: '' };
  for (let i = 0; i < CANES; i++) {
    const start = i * apart;
    weave.slantA += cane(start, 1, view, false);
    weave.slantB += cane(start, -1, view, false);
    weave.inside += cane(start, 1, view, true) + cane(start, -1, view, true);
    weave.crossings += crossings(start, spacing, view);
  }
  for (let down = spacing * 0.5; down < 0.97; down += spacing) {
    weave.rings += ring(down, view, false, RING_WIDTH);
    weave.inside += ring(down, view, true, RING_WIDTH);
  }
  weave.silhouette = silhouette(view);
  weave.cap = fullCircle(0, view);
  weave.mouth = fullCircle(1, view);
  weave.lip = ring(0.012, view, false, 8);
  weave.rim = ring(1, view, false, 11);
  weave.rimBack = ring(1, view, true, 9);
  weave.binding = binding(view);
  weave.rimHighlight = rimHighlight(view);
  weaves.set(key, weave);
  return weave;
}

/** The half of the basket behind whatever is inside it. */
export function dokoBack(): string {
  const glow =
    '<radialGradient id="dkGlow" cx=".5" cy=".88" r=".62"><stop offset="0" stop-color="#A9672A"/>' +
    `<stop offset=".5" stop-color="#7E4A22"/><stop offset="1" stop-color="${drawingKit.theme.interior}"/></radialGradient>`;
  return svg(
    WIDTH,
    HEIGHT,
    `<defs>${glow}</defs>` +
      '<path data-part="silhouette" fill="url(#dkGlow)"/><path data-part="mouth" fill="#6B4322"/>' +
      '<path data-part="inside" fill="#8F6230" opacity=".32"/><path data-part="rimBack" fill="#A8743A"/>',
    'dk',
  );
}

export function dokoFront(): string {
  const gradient = (id: string, light: string, middle: string, dark: string) =>
    `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="20" x2="240" y1="60" y2="110">` +
    `<stop offset="0" stop-color="${light}"/><stop offset=".45" stop-color="${middle}"/><stop offset="1" stop-color="${dark}"/>` +
    '</linearGradient>';
  const withShadow = (part: string, fill: string) =>
    `<path data-part="${part}" fill="#3A2413" opacity=".42" transform="translate(1.2 2)"/><path data-part="${part}" fill="url(#${fill})"/>`;
  const capStitches =
    'M99 19l20 11M112 16.5l27 14M127 15.5l26 13M145 17l17 8M99 27l22-11M112 31l28-14M128 32.5l26-13M145 30l17-9';
  return svg(
    WIDTH,
    HEIGHT,
    `<defs>${gradient('dkA', '#F3CC85', '#DDA853', '#A9732E')}${gradient('dkB', '#E6B667', '#CF9643', '#96632A')}` +
      `${gradient('dkC', '#F8DA9F', '#E6B765', '#B27C35')}</defs>` +
      '<path data-part="slantA" fill="url(#dkB)"/>' +
      withShadow('rings', 'dkA') +
      withShadow('slantB', 'dkC') +
      withShadow('crossings', 'dkB') +
      '<path data-part="lip" fill="url(#dkA)"/>' +
      '<g data-cap><path data-part="cap" fill="#A8743A"/><path data-part="cap" fill="#EFC988" transform="translate(0 -3)"/>' +
      `<g stroke="#C08A3E" stroke-width="2.4" stroke-linecap="round" fill="none"><path d="${capStitches}"/></g></g>` +
      '<path data-part="rim" fill="#6B4322" transform="translate(1 3)"/><path data-part="rim" fill="url(#dkA)"/>' +
      '<path data-part="binding" stroke="#A06D2C" stroke-width="2" stroke-linecap="round" fill="none"/>' +
      '<path data-part="rimHighlight" fill="#FBE6BC" opacity=".75"/>',
    'dk',
  );
}

/** Redraws the basket as seen from another angle. */
export function poseDoko(parts: Element[], view: number): void {
  const weave = weaveFor(view);
  for (const part of parts) part.setAttribute('d', weave[part.getAttribute('data-part')!]);
}
