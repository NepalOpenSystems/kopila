// The total, on one card, with both groups still to be seen in its dots.
import { prefersStill } from '../shared/clock.ts';
import { element, moveTo, px } from '../shared/page.ts';
import { Part } from './part.ts';

export type Total = { a: number; b: number; n: number };

const SPRING = 'cubic-bezier(.3,.7,.3,1)';
const dots = (count: number) => '<i></i>'.repeat(count);

export class TotalCard extends Part {
  private node: HTMLElement | null = null;
  total: Total | null = null;

  get width(): number {
    return (this.view.wide ? 176 : 212) * this.view.u;
  }

  get isShown(): boolean {
    return this.node !== null;
  }

  place(): void {
    if (!this.node) return;
    const { u, w, wide, middle, litY } = this.view;
    const { width } = this;
    const height = (wide ? 196 : 84) * u;
    let x = middle;
    if (wide) {
      const rowEnd = middle + this.player.litGround.row().halfWidth;
      x = Math.min((rowEnd + w) / 2, rowEnd + 56 * u + width / 2, w - 16 - width / 2);
    }
    const { style } = this.node;
    style.width = px(width);
    style.height = px(height);
    style.left = px(x - width / 2);
    style.top = px(wide ? litY - 62 * u - height / 2 : litY + 30 * u);
  }

  private face({ a, b, n }: Total): string {
    const { speaker } = this.player;
    const group = (count: number) => `<span style="--dc:${Math.min(2, count)}">${dots(count)}</span>`;
    const groups = group(a) + (b ? `<u></u>${group(b)}` : '');
    return `<b lang="${this.state.lang}">${speaker.digits(n)}</b><span class="two">${groups}</span>`;
  }

  /** `from` is where the child's own tag hangs, which then becomes the total. */
  show(total: Total, from: DOMRect | null = null): void {
    this.total = total;
    this.node = element('total', this.face(total));
    this.find('fx').append(this.node);
    this.place();
    if (prefersStill()) {
      this.node.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200, easing: SPRING });
    } else if (from) {
      const to = this.node.getBoundingClientRect();
      const x = from.left + from.width / 2 - to.left - to.width / 2;
      const y = from.top + from.height / 2 - to.top - to.height / 2;
      this.node.animate(
        [{ transform: `${moveTo(x, y)} scale(.42)` }, { transform: 'scale(1.06)', offset: 0.8 }, { transform: 'none' }],
        { duration: 560, easing: SPRING },
      );
    } else {
      this.node.animate(
        [
          { opacity: 0, transform: 'translateY(14px) scale(.8)' },
          { opacity: 1, transform: 'none' },
        ],
        { duration: 320, easing: SPRING },
      );
    }
  }

  /** While the guide counts, the card's dots fill one by one. `count` things are filled so far. */
  fill(count: number): void {
    this.node!.classList.add('fill');
    this.node!.querySelectorAll('i').forEach((dot, i) => dot.classList.toggle('on', i < count));
  }

  filled(): void {
    this.node!.classList.remove('fill');
  }

  relabel(): void {
    const number = this.node?.querySelector('b');
    if (!number || !this.total) return;
    number.textContent = this.player.speaker.digits(this.total.n);
    number.lang = this.state.lang;
  }

  /** Takes the card and the light away. */
  hide(): void {
    this.state.isLit = false;
    this.total = null;
    this.player.app.classList.remove('whole', 'lit');
    const { node } = this;
    if (!node) return;
    this.node = null;
    node.classList.add('gone');
    const fade = node.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 180, fill: 'forwards' });
    fade.onfinish = () => node.remove();
  }

  async untilGone(): Promise<void> {
    while (this.find('fx').querySelector('.gone')) await this.player.clock.wait(30);
  }
}
