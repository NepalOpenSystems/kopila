// The parent, Mother Hen: seen leaving at the start, and back at the end.
import { drawCharacter } from '../scene/drawings.ts';
import { ease, mix, prefersStill } from '../shared/clock.ts';
import { element, moveTo, px } from '../shared/page.ts';
import { Part } from './part.ts';

type Spot = 'open' | 'edge' | 'out' | 'far' | 'end';

/** The height of the drawing beside its width. */
const SHAPE = 0.7;

export class Hen extends Part {
  private node: HTMLElement | null = null;
  private from: Spot = 'open';
  private to: Spot = 'open';
  private progress = 0;
  private looksBack = false;

  appear(at: Spot): void {
    this.remove();
    const art = drawCharacter(this.player.boot.parent.id);
    this.node = element('hen', `<div class="sh"></div><div class="art">${art}</div>`);
    this.find('items').append(this.node);
    this.from = this.to = at;
    this.progress = 0;
    this.looksBack = false;
    this.place();
  }

  remove(): void {
    this.node?.remove();
    this.node = null;
  }

  /** The middle of the feet, the width, and which way the hen faces. */
  private spot(at: Spot): { x: number; y: number; width: number; facing: number } {
    const { u, w, wide, horizon, end } = this.view;
    if (at === 'end') return { x: end.henX, y: end.hen, width: end.henW, facing: 1 };
    if (at === 'far') return { x: -end.henW * 0.7, y: end.hen, width: end.henW, facing: 1 };
    const x = { out: -60 * u, edge: 46 * u, open: wide ? w * 0.125 : 88 * u }[at];
    return { x, y: horizon + (wide ? 8 : 1) * u, width: 84 * u, facing: -1 };
  }

  place(): void {
    if (!this.node) return;
    const from = this.spot(this.from);
    const to = this.spot(this.to);
    const between = (key: 'x' | 'y' | 'width') => mix(from[key], to[key], this.progress);
    const width = between('width');
    const height = width * SHAPE;
    const { style } = this.node;
    style.width = px(width);
    style.height = px(height);
    style.zIndex = this.from === 'far' ? '22' : '7';
    const facing = to.facing * (this.looksBack ? -1 : 1);
    style.transform = `${moveTo(between('x') - width / 2, between('y') - height)} scaleX(${facing})`;
  }

  async walk(from: Spot, to: Spot, ms: number): Promise<void> {
    const art = this.node!.querySelector<HTMLElement>('.art')!;
    this.from = from;
    this.to = to;
    this.progress = 0;
    if (prefersStill()) {
      this.progress = 1;
      this.place();
      return;
    }
    await this.player.clock.tween(
      ms,
      (eased, t) => {
        this.progress = eased;
        this.place();
        const slowing = 1 - t * t;
        const sway = Math.sin((t * ms) / 90) * 2.4 * slowing;
        const step = -Math.abs(Math.sin((t * ms) / 180)) * 3 * slowing;
        art.style.transform = `rotate(${sway}deg) translateY(${step}%)`;
      },
      ease.inOut,
    );
    art.style.transform = '';
  }

  /** Off along the wall, away from the guide, with one look back; gone before the rain line is said. */
  async leave(): Promise<void> {
    const { clock } = this.player;
    await clock.wait(350);
    await this.walk('open', 'edge', 1300);
    await clock.wait(120);
    this.looksBack = true;
    this.place();
    this.cluck();
    await clock.wait(800);
    this.looksBack = false;
    this.place();
    await clock.wait(120);
    await this.walk('edge', 'out', 1100);
    this.remove();
  }

  private cluck(): void {
    const { sounds } = this.player;
    for (const delay of [0, 0.17, 0.34]) sounds.tone(470, 330, 0.08, 0.05, 'sawtooth', delay);
    sounds.tone(620, 430, 0.22, 0.05, 'sawtooth', 0.62);
  }
}
