// The lit ground where everyone is counted: one pool of light for each group, which flow into one at "altogether".
import { ease, mix, prefersStill } from '../shared/clock.ts';
import { Part } from './part.ts';

/** How far a pool reaches past its last thing, and how much more when the two are joined. */
const EDGE = 0.5;
const SWELL = 0.06;

/** The lit row, always from left to right with a clear gap between the groups. Sizes are in pixels. */
export type LitRow = {
  /** The size of one thing. */
  size: number;
  startX: number;
  stepX: number;
  gap: number;
  length: number;
  /** Tall things stand in one line, without a second row behind. */
  isFlat: boolean;
  /** Half the width of the joined pool, with some air. */
  halfWidth: number;
};

type Pool = { middle: number; half: number };

export class LitGround extends Part {
  /** 0: two groups apart. 1: one whole. */
  joined = 0;
  brightness = 0;
  /** The middle and half the width of the light, for the beam. 0 while nobody is counted. */
  middle = 0;
  halfWidth = 0;

  forget(): void {
    this.middle = this.halfWidth = 0;
  }

  row(): LitRow {
    const { view } = this;
    const { u } = view;
    const { items } = this.player.things;
    const { a, b, all } = this.player.things.countedGroups();
    const isTall = Boolean(items[0] && this.player.kindOf(items[0].kind).tall);
    const steps = all.length - 1;

    // The joined pool, its bright edge and 8px of air must fit. Tall things need more room.
    const width = (view.wide ? Math.min(view.sceneW, view.w * 0.54) : view.sceneW) - 16 - 10 * u;
    const gap = a.length && b.length ? (isTall ? 0.42 : 0.56) : 0;
    const closest = isTall ? 0.9 : 0.72;
    const widest = isTall ? 0.96 : 0.86;
    const edges = 2 * (EDGE + SWELL);
    const size = Math.min((view.wide ? 1.42 : 1.3) * view.thingSize, width / (steps * closest + gap + edges));
    const step = steps < 1 ? 0 : Math.min(widest, (width / size - gap - edges) / steps);
    const length = (steps * step + gap) * size;
    return {
      size,
      startX: view.middle - length / 2,
      stepX: step * size,
      gap: gap * size,
      length,
      isFlat: isTall,
      halfWidth: length / 2 + (EDGE + SWELL) * size + 5 * u,
    };
  }

  draw(): void {
    const { a, b, all } = this.player.things.countedGroups();
    this.find('pool').style.opacity = String(this.brightness);
    if (!all.length) {
      this.halfWidth = 0;
      return;
    }
    const row = this.row();
    const endX = row.startX + row.length;
    const around = (from: number, to: number): Pool => ({
      middle: (from + to) / 2,
      half: (to - from) / 2 + EDGE * row.size,
    });
    const whole = around(row.startX, endX);
    let left = a.length ? around(row.startX, row.startX + (a.length - 1) * row.stepX) : null;
    let right = b.length ? around(row.startX + a.length * row.stepX + (a.length ? row.gap : 0), endX) : null;
    left ??= right!;
    right ??= left;
    whole.half += SWELL * row.size;
    this.halfWidth = whole.half * 0.92;
    this.middle = whole.middle;

    const y = this.view.litY - 0.08 * row.size;
    const height = 0.36 * row.size;
    const drawPool = (id: string, pool: Pool, edge: number) => {
      const node = this.find(id);
      node.setAttribute('cx', String(mix(pool.middle, whole.middle, this.joined)));
      node.setAttribute('cy', String(y));
      node.setAttribute('rx', String(mix(pool.half, whole.half, this.joined) + edge));
      node.setAttribute('ry', String(mix(height, height * 1.34, this.joined) + edge * 0.5));
    };
    const brightEdge = 5 * this.view.u;
    drawPool('pA0', left, brightEdge);
    drawPool('pB0', right, brightEdge);
    drawPool('pA', left, 0);
    drawPool('pB', right, 0);
    for (const id of ['pg', 'pr']) {
      const gradient = this.find(id);
      gradient.setAttribute('cx', String(whole.middle));
      gradient.setAttribute('cy', String(y));
      gradient.setAttribute('r', String(whole.half));
      gradient.setAttribute('gradientTransform', `translate(0 ${y * 0.6}) scale(1 .4)`);
    }
  }

  shine = (brightness: number, ms: number) => this.flow('brightness', brightness, ms);
  join = (ms: number) => this.flow('joined', 1, ms);

  private flow(part: 'joined' | 'brightness', target: number, ms: number): Promise<void> {
    const from = this[part];
    return this.player.clock.tween(
      prefersStill() ? 160 : ms,
      eased => {
        this[part] = mix(from, target, eased);
        this.draw();
        this.player.basket.draw();
      },
      ease.inOut,
    );
  }
}
