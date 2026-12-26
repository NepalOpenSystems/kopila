// A letter, a number or a shape to draw over with a finger. The pad knows which parts have been covered.
import theme from '@kopila/content/config/theme.json' with { type: 'json' };
import { STEPS } from '../config.ts';
import { element, px } from '../shared/page.ts';
import type { StepsPlayer } from './player.ts';

type Point = [number, number];

const PALE = '#C9DAD9';
/** Lines and simple shapes are drawn as strokes, on a square from 0 to 1. Letters come from the font. */
const STROKES: Record<string, Point[]> = {
  '/': [
    [0.28, 0.86],
    [0.72, 0.14],
  ],
  '|': [
    [0.5, 0.12],
    [0.5, 0.88],
  ],
  '△': [
    [0.5, 0.16],
    [0.88, 0.82],
    [0.12, 0.82],
    [0.5, 0.16],
  ],
  '-': [
    [0.12, 0.5],
    [0.88, 0.5],
  ],
};
const ARCS: Record<string, [x: number, y: number, radius: number, from: number, to: number]> = {
  '(': [0.82, 0.5, 0.46, Math.PI * 0.75, Math.PI * 1.25],
  '○': [0.5, 0.5, 0.36, 0, 7],
};
/** How thick the finger draws, as a part of the pad. */
const BRUSH = 0.085;

function square(size: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  return [canvas, canvas.getContext('2d')!];
}

export class TracePad {
  readonly node = element('pad');
  /** What happens once enough of it is covered. */
  onTraced: (() => void) | null = null;
  private readonly player: StepsPlayer;
  private readonly glyph: () => string;
  private readonly canvas = document.createElement('canvas');
  /** Shows where to begin. */
  private readonly dot = element('dot');
  /** The size of the pad in the canvas's own pixels. */
  private size = 0;
  private shape!: HTMLCanvasElement;
  private ink!: HTMLCanvasElement;
  /** Points spread over the shape, and which of them have been drawn over. */
  private points: Point[] = [];
  private covered = new Set<number>();
  private last: Point | null = null;

  constructor(player: StepsPlayer, glyph: () => string) {
    this.player = player;
    this.glyph = glyph;
    this.node.append(this.canvas, this.dot);
    this.listen();
  }

  private get brush(): CanvasRenderingContext2D {
    return this.canvas.getContext('2d')!;
  }

  /** Starts with a clean pad, in the size and the language of this moment. */
  begin(): void {
    const { clientWidth, clientHeight } = this.node;
    const side = Math.min(clientWidth, clientHeight);
    const density = Math.min(3, window.devicePixelRatio || 1);
    this.size = this.canvas.width = this.canvas.height = Math.round(side * density);
    this.canvas.style.width = this.canvas.style.height = px(side);
    this.shape = drawShape(this.glyph(), this.size);
    [this.ink] = square(this.size);
    this.points = pointsIn(this.shape);
    this.covered.clear();
    this.last = null;
    this.paint();

    // It begins at the upper left.
    const from = ([x, y]: Point) => y + x * 0.35;
    const [first] = [...this.points].sort((a, b) => from(a) - from(b));
    if (!first) return;
    this.dot.style.left = px((clientWidth - side) / 2 + first[0] / density);
    this.dot.style.top = px((clientHeight - side) / 2 + first[1] / density);
    this.dot.hidden = false;
  }

  showWhereToBegin(): void {
    this.player.motion.hop(this.dot);
  }

  /** The whole shape in ink, when it is done. */
  complete(): void {
    this.brush.clearRect(0, 0, this.size, this.size);
    this.tint(theme.ink);
    this.player.motion.hop(this.canvas);
  }

  /** For tests: draws over all of it. */
  traceAll(): void {
    this.points.forEach((point, i) => {
      if (i % 3) return;
      this.last = null;
      this.drawTo(point);
    });
  }

  private listen(): void {
    const { cue } = this.player;
    let isDown = false;
    this.node.addEventListener('pointerdown', event => {
      if (!this.onTraced) return;
      isDown = true;
      this.dot.hidden = true;
      this.last = null;
      cue.wait();
      this.node.setPointerCapture(event.pointerId);
      this.drawTo(this.pointOf(event));
      event.preventDefault();
    });
    this.node.addEventListener('pointermove', event => {
      if (!isDown) return;
      const steps = event.getCoalescedEvents?.() ?? [];
      for (const step of steps.length ? steps : [event]) this.drawTo(this.pointOf(step));
    });
    const lift = () => {
      if (!isDown) return;
      isDown = false;
      this.last = null;
      cue.wait();
    };
    this.node.addEventListener('pointerup', lift);
    this.node.addEventListener('pointercancel', lift);
  }

  private pointOf({ clientX, clientY }: PointerEvent): Point {
    const { left, top, width, height } = this.canvas.getBoundingClientRect();
    return [((clientX - left) * this.size) / width, ((clientY - top) * this.size) / height];
  }

  private drawTo(point: Point): void {
    const [x, y] = point;
    const from = this.last ?? point;
    const radius = this.size * BRUSH;
    const ink = this.ink.getContext('2d')!;
    ink.globalCompositeOperation = 'source-over';
    ink.strokeStyle = theme.ink;
    ink.lineWidth = radius * 2;
    ink.lineCap = 'round';
    ink.beginPath();
    ink.moveTo(...from);
    ink.lineTo(x + 0.1, y);
    ink.stroke();
    // Ink stays inside the shape, however the finger wanders.
    ink.globalCompositeOperation = 'destination-in';
    ink.drawImage(this.shape, 0, 0);

    const steps = Math.max(1, Math.ceil(Math.hypot(x - from[0], y - from[1]) / (radius * 0.6)));
    for (let i = 1; i <= steps; i++) {
      this.cover([from[0] + ((x - from[0]) * i) / steps, from[1] + ((y - from[1]) * i) / steps], radius);
    }
    this.last = point;
    this.paint();
    if (this.covered.size >= this.points.length * STEPS.tracedEnough) {
      const { onTraced } = this;
      this.onTraced = null;
      onTraced?.();
    }
  }

  private cover([x, y]: Point, radius: number): void {
    this.points.forEach((point, i) => {
      if (this.covered.has(i) || Math.hypot(point[0] - x, point[1] - y) >= radius) return;
      this.covered.add(i);
      if (this.covered.size % 9) return;
      // The pitch climbs as the shape fills.
      const climb = (380 * this.covered.size) / this.points.length;
      this.player.sounds.tone(420 + climb, 440 + climb, 0.07, 0.035);
    });
  }

  private paint(): void {
    this.brush.clearRect(0, 0, this.size, this.size);
    this.tint(PALE);
    this.brush.drawImage(this.ink, 0, 0);
  }

  private tint(colour: string): void {
    const [layer, context] = square(this.size);
    context.drawImage(this.shape, 0, 0);
    context.globalCompositeOperation = 'source-in';
    context.fillStyle = colour;
    context.fillRect(0, 0, this.size, this.size);
    this.brush.drawImage(layer, 0, 0);
  }
}

function drawShape(glyph: string, size: number): HTMLCanvasElement {
  const [canvas, context] = square(size);
  context.lineWidth = size * 0.1;
  context.lineCap = context.lineJoin = 'round';
  context.beginPath();
  if (STROKES[glyph]) {
    for (const [x, y] of STROKES[glyph]) context.lineTo(x * size, y * size);
    if (glyph === '△') context.closePath();
    context.stroke();
  } else if (ARCS[glyph]) {
    const [x, y, radius, from, to] = ARCS[glyph];
    context.arc(x * size, y * size, radius * size, from, to);
    context.stroke();
  } else {
    drawLetter(context, glyph, size);
  }
  return canvas;
}

/** A letter from the font, as large as fits. */
function drawLetter(context: CanvasRenderingContext2D, letter: string, size: number): void {
  let fontSize = size * 0.8;
  const measure = () => {
    context.font = `600 ${fontSize}px Anek, sans-serif`;
    const box = context.measureText(letter);
    const { actualBoundingBoxLeft: left, actualBoundingBoxRight: right } = box;
    const { actualBoundingBoxAscent: ascent, actualBoundingBoxDescent: descent } = box;
    return { left, right, ascent, descent, width: left + right, height: ascent + descent };
  };
  context.textAlign = 'center';
  context.textBaseline = 'alphabetic';
  let box = measure();
  for (let tries = 0; tries < 11 && (box.width >= size * 0.86 || box.height >= size * 0.86); tries++) {
    fontSize *= 0.92;
    box = measure();
  }
  // Small letters and digits may fill the pad.
  if (/^[a-z0-9]$/.test(letter) || box.height < size * 0.6) {
    fontSize *= Math.min((size * 0.78) / box.height, (size * 0.86) / box.width);
    box = measure();
  }
  context.fillText(letter, (size + box.left - box.right) / 2, (size + box.ascent - box.descent) / 2);
}

/** Points on a grid, wherever the shape is. */
function pointsIn(shape: HTMLCanvasElement): Point[] {
  const size = shape.width;
  if (!size) return [];
  const { data } = shape.getContext('2d')!.getImageData(0, 0, size, size);
  const gap = Math.max(5, Math.round(size / 60));
  const points: Point[] = [];
  for (let y = gap >> 1; y < size; y += gap) {
    for (let x = gap >> 1; x < size; x += gap) if (data[(y * size + x) * 4 + 3] > 128) points.push([x, y]);
  }
  return points;
}
