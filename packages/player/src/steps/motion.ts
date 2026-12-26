// Small movements. They never hold anything up, and a device that asks for less movement gets none.
import { prefersStill } from '../shared/clock.ts';
import { moveTo } from '../shared/page.ts';
import { Part } from './part.ts';

const SPRING = 'cubic-bezier(.3,.7,.3,1)';
const STILL = { transform: 'none' };

export class Motion extends Part {
  animate(node: Element, frames: Keyframe[], ms: number): Promise<void> {
    if (prefersStill()) return Promise.resolve();
    const animation = node.animate(frames, { duration: ms / this.player.clock.speed, easing: SPRING });
    return new Promise(resolve => {
      animation.onfinish = animation.oncancel = () => resolve();
    });
  }

  hop(node: Element): void {
    this.animate(node, [STILL, { transform: 'translateY(-12%) scale(1.04)' }, STILL], 340);
  }

  shake(node: Element): void {
    const steps = [-5, 5, -3].map(x => ({ transform: `translateX(${x}px)` }));
    this.animate(node, [STILL, ...steps, STILL], 360);
  }

  /** Comes into view from a little lower. */
  rise(node: Element, distance: number, ms: number): void {
    this.animate(
      node,
      [
        { opacity: 0, transform: `translateY(${distance}px)` },
        { opacity: 1, transform: 'none' },
      ],
      ms,
    );
  }

  fadeIn(node: Element, ms: number): void {
    this.animate(node, [{ opacity: 0 }, { opacity: 1 }], ms);
  }

  /** Glides to where the element is now from where it was. */
  glideFrom(before: DOMRect, node: Element, ms: number): Promise<void> {
    const now = node.getBoundingClientRect();
    if (!now.width) return Promise.resolve();
    const offset = moveTo(before.left - now.left, before.top - now.top);
    const start = { transformOrigin: '0 0', transform: `${offset} scale(${before.width / now.width})` };
    return this.animate(node, [start, { transformOrigin: '0 0', transform: 'none' }], ms);
  }

  /** Moves an element in the page and lets it glide there. */
  glide(node: Element, change: () => void, ms: number): Promise<void> {
    const before = node.getBoundingClientRect();
    change();
    return this.glideFrom(before, node, ms);
  }
}
