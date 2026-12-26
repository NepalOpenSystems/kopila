// Invisible buttons over the things and the groups, large enough for small fingers and named for screen readers.
import { button, moveTo, px } from '../shared/page.ts';
import { Part } from './part.ts';
import type { Item } from './things.ts';

export type TouchTarget = {
  node: HTMLButtonElement;
  /** What it covers: one thing, or a whole group. */
  items: Item[];
  /** Set when it covers one thing. */
  item?: Item;
  /** Set when it covers a group. */
  side?: 'a' | 'b';
  isGone: boolean;
  press: () => void;
};

export class TouchTargets extends Part {
  all: TouchTarget[] = [];

  private add(items: Item[], action: () => void): TouchTarget {
    const node = button('');
    const target: TouchTarget = {
      node,
      items,
      isGone: false,
      press: () => {
        if (target.isGone) return;
        this.player.cue.wait();
        action();
      },
    };
    node.lang = this.state.lang;
    node.addEventListener('click', () => {
      if (this.player.pointer.hasJustTouched) return;
      this.player.sounds.turnOn();
      target.press();
    });
    this.find('hits').append(node);
    this.all.push(target);
    return target;
  }

  addForItem(item: Item, action: () => void): void {
    const target = this.add([item], action);
    target.item = item;
    item.target = target;
    this.nameItem(item);
    this.placeOnItem(item);
    item.node.classList.add('can');
  }

  addForGroup(side: 'a' | 'b', items: Item[], action: () => void): void {
    for (const item of items) item.node.classList.add('can');
    const target = this.add(items, action);
    target.side = side;
    target.node.setAttribute('aria-label', this.groupName(side));
    target.node.innerHTML = '<span class="pip"></span>';
    this.placeOnGroup(target);
  }

  clear(): void {
    for (const target of this.all) {
      target.isGone = true;
      target.node.remove();
    }
    this.all = [];
    this.find('hits').className = '';
    for (const item of this.player.things.items) {
      item.target = null;
      item.node.classList.remove('can', 'over');
    }
  }

  /** At least 72px where there is room. Under the weave it is only as big as the thing. */
  placeOnItem(item: Item): void {
    if (!item.target) return;
    const { view, state } = this;
    const { u, wide, thingSize } = view;
    const isUnderBasket = item.at === 'in';
    let size = Math.max(view.touchSize, thingSize * item.size);
    let y = item.y - size;
    if (isUnderBasket) {
      size = Math.min(thingSize * 0.74, 48 * u);
      y = item.y - size;
    } else if (item.at === 'home' && this.player.things.spot(item).isBehind) {
      // Someone stands in front, so this target ends where that one begins.
      const rowStep = item.side === 'row' ? (wide ? 62 : 72) * u : view.groupStepY;
      y = item.y + (state.isLow && !wide ? 74 * u : rowStep) - 2 * size;
    }
    const { style, classList } = item.target.node;
    style.width = style.height = px(size);
    style.transform = moveTo(item.x - size / 2, y);
    classList.toggle('in', isUnderBasket);
  }

  private placeOnGroup({ node, items }: TouchTarget): void {
    const { u, w, thingSize } = this.view;
    const spots = items.map(item => this.player.things.spot(item));
    const xs = spots.map(spot => spot.x);
    const ys = spots.map(spot => spot.y);
    const left = Math.max(2, Math.min(...xs) - thingSize * 0.6);
    const right = Math.min(w - 2, Math.max(...xs) + thingSize * 0.6);
    const top = Math.min(...ys) - thingSize;
    const bottom = Math.max(...ys) + 14 * u;
    node.style.width = px(right - left);
    node.style.height = px(bottom - top);
    node.style.transform = moveTo(left, top);
  }

  placeAll(): void {
    for (const target of this.all) if (target.side) this.placeOnGroup(target);
  }

  /** "Chick 2 of 5, counted" */
  nameItem(item: Item): void {
    if (!item.target) return;
    const { texts, speaker, things } = this.player;
    const { lang, phase } = this.state;
    const parts = [
      texts.which
        .replace('{thing}', this.player.kindOf(item.kind)[lang])
        .replace('{i}', speaker.digits(things.items.indexOf(item) + 1))
        .replace('{of}', speaker.digits(things.items.length)),
    ];
    if (phase === 'make' && item.at === 'in') parts.push(texts.inside);
    if (item.isMarked) parts.push(texts.counted);
    item.target.node.setAttribute('aria-label', parts.join(', '));
    item.target.node.lang = lang;
  }

  private groupName(side: 'a' | 'b'): string {
    return this.player.texts[side === 'a' ? 'left' : 'right'];
  }

  relabel(): void {
    for (const { node, side } of this.all) {
      node.lang = this.state.lang;
      if (side) node.setAttribute('aria-label', this.groupName(side));
    }
  }

  /** Where things overlap, takes the one whose middle is closest to the finger. */
  nearest(node: Element, x: number, y: number): TouchTarget | undefined {
    const touched = this.all.find(target => target.node === node);
    if (!touched?.item) return touched;
    let best = touched;
    let bestDistance = Infinity;
    for (const target of this.all) {
      if (!target.item || getComputedStyle(target.node).pointerEvents === 'none') continue;
      const box = target.node.getBoundingClientRect();
      if (x < box.left || x > box.right || y < box.top || y > box.bottom) continue;
      const distance = Math.hypot(x - box.left - box.width / 2, y - box.top - box.height / 2);
      if (distance < bestDistance) {
        bestDistance = distance;
        best = target;
      }
    }
    return best;
  }
}
