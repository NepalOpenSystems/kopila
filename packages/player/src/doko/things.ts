// The things to count: chicks, fruit and so on. Each one is in a place, and the scene decides where that is on screen.
// The two groups are never merged into one heap: every arrangement keeps a gap between them.
import { drawThing } from '../scene/drawings.ts';
import { ease, mix, prefersStill } from '../shared/clock.ts';
import { element, moveTo } from '../shared/page.ts';
import type { DokoView } from './view.ts';
import { Part } from './part.ts';
import type { TouchTarget } from './touch-targets.ts';

/** The first group, the second, or one group that stands in a row. */
export type Side = 'a' | 'b' | 'row';

/** home: outside, in its group. in: under the basket. count: in the lit row. end: in the last picture. */
export type Whereabouts = 'home' | 'in' | 'count' | 'end';

export type Item = {
  kind: string;
  side: Side;
  /** Its number in its group, and how many are in the group. */
  i: number;
  of: number;
  id: number;
  at: Whereabouts;
  /** Where it is on screen: the middle of its feet, and its size. */
  x: number;
  y: number;
  size: number;
  node: HTMLElement;
  art: HTMLElement;
  flip: HTMLElement;
  number: HTMLElement;
  /** Whatever is moving it now. A newer move takes over from an older one. */
  mover: object | null;
  /** The number it was given when it was counted. */
  count: number | null;
  isMarked: boolean;
  target: TouchTarget | null;
};

type Spot = { x: number; y: number; size: number; isBehind: boolean };
type Groups = { a: Item[]; b: Item[]; all: Item[] };

/** How a small group stands: steps to the side, and rows behind. */
const FORMATIONS: Record<number, [number, number][]> = {
  1: [[0, 0]],
  2: [
    [-0.5, 0],
    [0.5, 0],
  ],
  3: [
    [-0.5, 0],
    [0.5, 0],
    [0, -1],
  ],
  4: [
    [-0.5, 0],
    [0.5, 0],
    [-0.5, -1],
    [0.5, -1],
  ],
  5: [
    [-1, 0],
    [0, 0],
    [1, 0],
    [-0.5, -1],
    [0.5, -1],
  ],
};
const LARGEST_FORMATION = 5;
/** Walkers lean a little, each its own way. */
const LEANS = [0, -4, 3, -2, 5, -3, 2, 4];

const bySide = (a: Item, b: Item) => (a.side === b.side ? a.i - b.i : a.side < b.side ? -1 : 1);

function groupsOf(items: Item[]): Groups {
  return { a: items.filter(item => item.side !== 'b'), b: items.filter(item => item.side === 'b'), all: items };
}

export class Things extends Part {
  items: Item[] = [];

  in(side: Side): Item[] {
    return this.items.filter(item => item.side === side);
  }

  at(place: Whereabouts): Item[] {
    return this.items.filter(item => item.at === place);
  }

  get ordered(): Item[] {
    return [...this.items].sort(bySide);
  }

  get underBasket(): Item[] {
    return this.at('in').sort(bySide);
  }

  get counted(): Item[] {
    return this.at('count').sort(bySide);
  }

  countedGroups(): Groups {
    return groupsOf(this.counted);
  }

  private isWalker(item: Item): boolean {
    return this.player.kindOf(item.kind).moves === 'walk';
  }

  // ---- where each one belongs

  spot(item: Item): Spot {
    if (item.at === 'end') return this.lastSpot(item);
    if (item.at === 'count') return this.litSpot(item);
    if (item.at === 'in') return this.basketSpot(item);
    return item.side === 'row' ? this.rowSpot(item) : this.groupSpot(item);
  }

  private litSpot(item: Item): Spot {
    const row = this.player.litGround.row();
    const { a, b } = this.countedGroups();
    const isSecond = item.side === 'b';
    const i = (isSecond ? b : a).indexOf(item);
    const place = i + (isSecond ? a.length : 0);
    const isBehind = !row.isFlat && i % 2 === 1;
    return {
      x: row.startX + place * row.stepX + (isSecond ? row.gap : 0),
      y: this.view.litY - (isBehind ? 0.3 * row.size : 0),
      size: row.size / this.view.thingSize,
      isBehind,
    };
  }

  private basketSpot(item: Item): Spot {
    const { dokoUnit, dokoX, dokoY, u } = this.view;
    const { a, b } = groupsOf(this.isMaking ? this.underBasket : this.items);
    const isSecond = item.side === 'b';
    const own = isSecond ? b : a;
    const [side, back] = FORMATIONS[Math.min(LARGEST_FORMATION, own.length)][own.indexOf(item)] ?? [0, 0];
    const step = (item.of === LARGEST_FORMATION ? 50 : 40) * dokoUnit;
    let middle = 0;
    if (a.length && b.length) {
      const widthA = a.length > 1 ? step : 0;
      const widthB = b.length > 1 ? step : 0;
      const apart = (widthA + widthB) / 2 + 72 * dokoUnit;
      middle = (isSecond ? apart / 2 : -apart / 2) + (widthA - widthB) / 4;
    }
    return {
      x: dokoX + middle + side * step,
      y: dokoY + 3 * u + back * 37 * dokoUnit,
      size: 0.74,
      isBehind: back !== 0,
    };
  }

  private rowSpot(item: Item): Spot {
    const { u, wide, middle } = this.view;
    const [side, back] = FORMATIONS[item.of]?.[item.i] ?? [item.i - (item.of - 1) / 2, 0];
    return {
      x: middle + side * Math.max(94 * u, 66),
      y: this.waitingY - 4 * u + back * (wide ? 62 : 72) * u,
      size: 1,
      isBehind: back !== 0,
    };
  }

  private groupSpot(item: Item): Spot {
    const { u, wide, middle, groupX, groupStepX, groupStepY } = this.view;
    const [side, back] = FORMATIONS[item.of][item.i];
    const stepX = this.player.kindOf(item.kind).tall ? Math.max(63 * u, 56) : groupStepX;
    const stepY = this.state.isLow && !wide ? 74 * u : groupStepY;
    return {
      x: middle + (item.side === 'a' ? -1 : 1) * groupX + side * stepX,
      y: this.waitingY - 2 * u + back * stepY - (item.of < 3 ? 12 * u : 0),
      size: 1,
      isBehind: back !== 0,
    };
  }

  private lastSpot(item: Item): Spot {
    const { u, wide, end } = this.view;
    const i = this.items.indexOf(item);
    const isBehind = i % 2 === 1;
    return {
      x: end.henX + (i - (this.items.length - 1) / 2) * (wide ? 58 : 50) * u - 10 * u,
      y: end.hen + (isBehind ? 12 : 27) * u,
      size: wide ? 0.98 : 0.92,
      isBehind,
    };
  }

  /** The line on which those outside stand. */
  private get waitingY(): number {
    return this.state.isLow ? this.view.lowFrontY : this.view.frontY;
  }

  /** In a `make` round only those under the basket are arranged there, because the child picks them one by one. */
  private get isMaking(): boolean {
    return this.player.roundCalled(this.state.round)?.mode === 'make';
  }

  // ---- drawing them

  add(kind: string, side: Side, i: number, of: number): Item {
    const id = this.items.length;
    const node = element(
      'it',
      `<div class="ring"></div><div class="halo"></div><div class="sh"></div>` +
        `<div class="art"><div class="flip">${drawThing(kind, id)}</div></div><div class="num"></div>`,
    );
    node.dataset.k = this.player.kindOf(kind).moves;
    node.style.setProperty('--d', `${-(id * 0.37)}s`);
    this.find('items').append(node);
    const part = (selector: string) => node.querySelector<HTMLElement>(selector)!;
    const item: Item = {
      kind,
      side,
      i,
      of,
      id,
      node,
      at: 'home',
      x: 0,
      y: 0,
      size: 1,
      art: part('.art'),
      flip: part('.flip'),
      number: part('.num'),
      mover: null,
      count: null,
      isMarked: false,
      target: null,
    };
    if (this.isWalker(item)) part('.bod').style.rotate = `${LEANS[id % LEANS.length]}deg`;
    this.items.push(item);
    this.rest(item);
    return item;
  }

  /** Puts one at a point on screen, `height` above the ground. */
  put(item: Item, x: number, y: number, size: number, height = 0): void {
    const { thingSize } = this.view;
    item.x = x;
    item.y = y;
    item.size = size;
    item.node.style.transform = `${moveTo(x - thingSize / 2, y - thingSize)} scale(${size})`;
    item.art.style.transform = height ? `translateY(${-height}px)` : '';
    if (item.target) this.player.targets.placeOnItem(item);
  }

  place(item: Item): void {
    const { x, y, size } = this.spot(item);
    this.put(item, x, y, size);
    this.stack(item);
  }

  placeAll(): void {
    for (const item of this.items) if (!item.mover) this.place(item);
    this.player.targets.placeAll();
    this.player.litGround.draw();
    this.player.screens.placeChick();
    this.player.hen.place();
  }

  /** Who stands in front of whom. */
  stack(item: Item): void {
    const [front, back] = { in: [24, 21], count: [36, 34], end: [26, 25], home: [34, 31] }[item.at];
    item.node.style.zIndex = String(this.spot(item).isBehind ? back : front);
  }

  turn(item: Item, direction: 1 | -1): void {
    item.flip.style.transform = direction < 0 ? 'scaleX(-1)' : '';
  }

  /** Walkers turn to the middle. Fruit lies as it was drawn. */
  rest(item: Item): void {
    if (!this.isWalker(item)) {
      item.flip.style.transform = '';
      return;
    }
    const isRightOfRow = item.side === 'row' && item.i % 5 > 1 && item.i !== 3;
    this.turn(item, item.side === 'b' || isRightOfRow ? -1 : 1);
  }

  makeSound(item: Item): void {
    this.player.sounds.ofThings[this.player.kindOf(item.kind).sound](item.id);
  }

  /** Walks to wherever `spot` says, asking again on every frame. */
  async go(item: Item, ms?: number): Promise<void> {
    const { clock } = this.player;
    const mover = (item.mover = {});
    const start = { x: item.x, y: item.y, size: item.size };
    const goal = this.spot(item);
    const distance = Math.hypot(goal.x - start.x, goal.y - start.y);
    if (distance < 1 && Math.abs(goal.size - start.size) < 0.01) {
      item.mover = null;
      this.place(item);
      return;
    }
    if (prefersStill()) return this.fadeAcross(item);

    const { u } = this.view;
    const kind = this.player.kindOf(item.kind);
    const isGoingRight = goal.x > start.x;
    const hops = Math.max(1, Math.round(distance / (46 * u)));
    const rolls = kind.moves === 'roll' && distance > 60 * u;
    if (kind.moves === 'walk' && Math.abs(goal.x - start.x) > 6) this.turn(item, isGoingRight ? 1 : -1);
    item.node.classList.add('run');

    const { run } = clock;
    let view: DokoView = this.view;
    await this.player.moved(async () => {
      try {
        await clock.tween(
          ms ?? Math.max(300, Math.min(760, (distance / u) * 3.2)),
          (eased, t) => {
            if (item.mover !== mover) return;
            if (view !== this.view) {
              start.x *= this.view.w / view.w;
              start.y *= this.view.h / view.h;
              view = this.view;
            }
            const now = this.spot(item);
            const height = Math.abs(Math.sin(t * Math.PI * hops)) * (rolls ? 5 : 13) * this.view.u;
            this.put(
              item,
              mix(start.x, now.x, eased),
              mix(start.y, now.y, eased),
              mix(start.size, now.size, eased),
              height,
            );
            if (rolls) item.flip.style.transform = `rotate(${(1 - eased) * (isGoingRight ? -300 : 300)}deg)`;
            if (t > 0.4) this.stack(item);
          },
          ease.inOut,
        );
      } finally {
        if (run === clock.run && item.mover === mover) {
          item.mover = null;
          item.node.classList.remove('run');
          this.place(item);
        }
      }
    });
  }

  private fadeAcross(item: Item): Promise<void> {
    const { clock } = this.player;
    return this.player.moved(async () => {
      await clock.tween(120, eased => this.fade(item, 1 - eased));
      this.place(item);
      await clock.tween(120, eased => this.fade(item, eased));
      item.mover = null;
    });
  }

  fade(item: Item, opacity: number): void {
    item.node.style.opacity = String(opacity);
  }

  hop(item: Item, height = 15): void {
    if (prefersStill()) {
      const brighter = 'brightness(1.16) drop-shadow(0 0 5px #fff)';
      item.art.animate([{ filter: 'none' }, { filter: brighter }, { filter: 'none' }], { duration: 500 });
      return;
    }
    item.art.animate(
      [
        { transform: 'none' },
        { transform: 'scale(1.05,.92)', offset: 0.18 },
        { transform: `translateY(${-height * this.view.u}px)`, offset: 0.5 },
        { transform: 'scale(1.05,.93)', offset: 0.84 },
        { transform: 'none' },
      ],
      { duration: 460, easing: 'ease-in-out' },
    );
  }

  /** One after another, with the sound of the first. */
  hopTogether(items: Item[]): void {
    items.forEach((item, i) => {
      this.player.clock.after(i * 90, () => {
        if (!item.mover) this.hop(item);
        if (i === 0) this.makeSound(item);
      });
    });
  }

  // ---- counting them

  /** Lights one up as number `count`, or puts its light out with null. A quiet mark is a dot without the number. */
  light(item: Item, count: number | null, isQuiet = false): void {
    const { classList } = item.node;
    const isUnderBasket = Boolean(item.target) && item.at === 'in';
    item.count = count;
    item.isMarked = count !== null;
    classList.toggle('lit', item.isMarked);
    classList.toggle('has', item.isMarked);
    classList.toggle('dot', isQuiet);
    classList.toggle('over', isUnderBasket);
    item.number.textContent = count && !isQuiet ? this.player.speaker.digits(count) : '';
    item.number.lang = this.state.lang;
    if (!item.target) return;
    // Under the weave a mark cannot be seen, so the touch target on top of it shows it.
    const mark = `<span class="mark${isQuiet ? ' plain' : ''}">${item.number.textContent}</span>`;
    item.target.node.innerHTML = count && isUnderBasket ? mark : '';
    this.player.targets.nameItem(item);
  }

  unlight(): void {
    for (const item of this.items) this.light(item, null);
  }

  /** A warm light on a whole group, while the guide talks about it. */
  glow(items: Item[], isOn: boolean): void {
    for (const item of items) {
      item.node.classList.toggle('lit', isOn);
      item.node.classList.toggle('warm', isOn);
      if (isOn) this.hop(item);
    }
  }

  /** The numbers again, in the other language. */
  relabel(): void {
    for (const item of this.items) {
      if (item.count && !item.node.classList.contains('dot')) {
        const text = this.player.speaker.digits(item.count);
        item.number.textContent = text;
        item.number.lang = this.state.lang;
        const mark = item.target?.node.querySelector('.mark');
        if (mark) mark.textContent = text;
      }
      this.player.targets.nameItem(item);
    }
  }

  clear(): void {
    for (const item of this.items) item.node.remove();
    this.items = [];
    this.player.targets.clear();
  }
}
