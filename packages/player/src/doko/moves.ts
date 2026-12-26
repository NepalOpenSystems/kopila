// What happens in the yard, move by move. The rounds in rounds/ are made of these.
import type { DokoRound, NumberValues } from '@kopila/core';
import { ease, ignore, mix, prefersStill, quiet } from '../shared/clock.ts';
import { Part } from './part.ts';
import type { Item, Whereabouts } from './things.ts';
import type { Total } from './total-card.ts';

/** A round with things in it. */
export type FullRound = DokoRound & { thing: string; groups: number[] };

const MISSES = ['miss', 'miss2', 'miss3'];

/** The numbers a line of this round may say. */
export function numbersOf({ groups: [a, b = 0], target }: FullRound): Total & NumberValues {
  return { a, b, n: a + b, t: target };
}

export class Moves extends Part {
  /** In a `make` round: how many things are on their way in or out. */
  choosing = 0;
  private missesSaid = 0;

  // ---- coming and going

  /** Puts this round's things into the yard. */
  set(round: FullRound): void {
    const { groups, thing } = round;
    const sides = groups.length === 1 ? (['row'] as const) : (['a', 'b'] as const);
    sides.forEach((side, k) => {
      for (let i = 0; i < groups[k]; i++) this.player.things.add(thing, side, i, groups[k]);
    });
  }

  /** One comes in from the side of the yard, after `order` others. */
  async enter(item: Item, order: number, fromLeft: boolean): Promise<void> {
    const { things, clock } = this.player;
    const { thingSize, w } = this.view;
    const { y, size } = things.spot(item);
    things.put(item, fromLeft ? -thingSize : w + thingSize, y, size);
    things.stack(item);
    things.fade(item, prefersStill() ? 0 : 1);
    await clock.wait(order * 80);
    if (order % 2 === 0) things.makeSound(item);
    if (prefersStill()) {
      things.place(item);
      await clock.tween(200, eased => things.fade(item, eased));
    } else {
      await things.go(item, 600);
    }
    things.rest(item);
  }

  async everyoneIn(round: FullRound): Promise<void> {
    this.set(round);
    const comesFromLeft = ({ side, i }: Item) => side === 'a' || (side === 'row' && i % 3 < 1);
    await Promise.all(this.player.things.items.map((item, k) => this.enter(item, k, comesFromLeft(item))));
  }

  /** Before the last picture: card, numbers, light and dark all gone, everyone still standing there. */
  async clearStage(): Promise<void> {
    const { clock, litGround, targets, things, totalCard } = this.player;
    totalCard.hide();
    things.unlight();
    targets.clear();
    await litGround.shine(0, 320);
    await totalCard.untilGone();
    litGround.joined = 0;
    await clock.wait(260);
  }

  /** Walkers go home. Fruit is carried off. */
  async everyoneOut(): Promise<void> {
    const { basket, litGround, targets, things, totalCard } = this.player;
    totalCard.hide();
    things.unlight();
    targets.clear();
    quiet(litGround.shine(0, 260));
    await Promise.all(things.items.map((item, k) => this.leave(item, k)));
    litGround.joined = 0;
    basket.lightForward = 0;
    things.clear();
  }

  private async leave(item: Item, order: number): Promise<void> {
    const { clock, things } = this.player;
    await clock.wait(order * 50);
    const walks = this.player.kindOf(item.kind).moves === 'walk';
    if (walks && !prefersStill() && item.at !== 'end') {
      const startX = item.x;
      const mover = {};
      item.at = 'home';
      item.mover = mover;
      this.player
        .moved(() =>
          clock.tween(
            560,
            (eased, t) => {
              if (item.mover !== mover) return;
              const { u } = this.view;
              things.put(item, startX + eased * 190 * u, item.y, item.size, Math.abs(Math.sin(t * 9)) * 9 * u);
            },
            ease.inOut,
          ),
        )
        .catch(ignore);
      things.turn(item, 1);
      await clock.wait(240);
    }
    await clock.tween(220, eased => things.fade(item, 1 - eased));
  }

  // ---- into the basket

  /** The basket opens its mouth, they run in, and it drops. Returns how many have been counted. */
  async sendIn(items: Item[], { aloud = false, from = 0, staysUp = false } = {}): Promise<number> {
    const { basket, clock, sounds, speaker, things } = this.player;
    const { run } = clock;
    let count = from;
    if (basket.lift < 0.95) await basket.liftTo(1, 380);
    const already = things.underBasket;
    for (const item of items) {
      item.at = 'in';
      item.node.classList.remove('can');
    }
    const walks = already.map(item => things.go(item, 260));
    for (const item of items) {
      const walk = things.go(item, 520).then(() => {
        things.makeSound(item);
        things.rest(item);
      });
      walks.push(walk);
      if (!aloud) {
        await clock.wait(110);
        continue;
      }
      await walk;
      count++;
      things.light(item, count);
      sounds.bell(count, 0.08);
      await Promise.all([speaker.count(count), clock.wait(420)]);
      clock.guard(run);
    }
    await Promise.all(walks);
    if (staysUp) return count;
    await clock.wait(120);
    await basket.drop();
    return count;
  }

  /** The child sends in one group and then the other, in either order. */
  async gather(round: DokoRound): Promise<void> {
    const { clock, cue, pointer, speaker, targets, things } = this.player;
    const { run } = clock;
    const [line] = round.say;
    const waiting: ('a' | 'b')[] = ['a', 'b'];
    const showNext = () => things.hopTogether(things.in(waiting[0]));

    this.state.phase = 'gather';
    await new Promise<void>((resolve, reject) => {
      let isBusy = false;
      let count = 0;
      const send = async (side: 'a' | 'b') => {
        if (isBusy || !waiting.includes(side)) return;
        isBusy = true;
        waiting.splice(waiting.indexOf(side), 1);
        cue.clear();
        targets.clear();
        speaker.voice.stop();
        clock.guard(run);
        count = await this.sendIn(things.in(side), { aloud: round.arrive, from: count });
        if (!waiting.length) return resolve();
        isBusy = false;
        offer();
        cue.set(line, showNext);
        showNext();
      };
      const offer = () => {
        targets.clear();
        for (const side of waiting) {
          targets.addForGroup(side, things.in(side), () => {
            send(side).catch(reject);
          });
        }
        pointer.focus(targets.all[0]?.node);
      };
      offer();
      things.hopTogether(things.in('a'));
      clock.after(480, () => {
        if (run === clock.run && waiting.length === 2) things.hopTogether(things.in('b'));
      });
      cue.set(line, showNext);
      speaker.say(line).catch(reject);
    });
    speaker.clearCaption();
    await clock.wait(200);
    things.unlight();
  }

  // ---- the reveal

  /** Waits for the one act that commits, then clears what belonged to the question. */
  async untilLifted(): Promise<void> {
    await this.player.pointer.lifted();
    this.endQuestion();
    this.player.things.unlight();
    this.player.hold(false);
  }

  endQuestion(): void {
    const { cards, cue, speaker, targets } = this.player;
    cue.clear();
    this.state.phase = 'reveal';
    speaker.line = null;
    speaker.voice.stop();
    targets.clear();
    cards.allowLift(false);
    speaker.clearCaption();
  }

  async openBasket(): Promise<void> {
    const { basket, camera, litGround } = this.player;
    litGround.forget();
    camera.aim();
    await basket.liftTo(1, basket.lift > 0.3 ? 220 : 560);
  }

  /** The joining: everyone steps out into the light, still in their two groups. */
  async intoLight(items: Item[]): Promise<void> {
    const { app, camera, clock, litGround, speaker, things } = this.player;
    this.state.isLit = true;
    speaker.placeCaption();
    litGround.joined = 0;
    app.classList.add('lit');
    for (const item of items) item.at = 'count';
    camera.aim();
    await Promise.all([
      litGround.shine(1, 520),
      this.moveLight(1, prefersStill() ? 160 : 520),
      ...items.map(async (item, k) => {
        await clock.wait(k * 60);
        await things.go(item, 620);
        things.makeSound(item);
        things.rest(item);
      }),
    ]);
  }

  private moveLight(target: number, ms: number): Promise<void> {
    const { basket, clock } = this.player;
    const from = basket.lightForward;
    return clock.tween(
      ms,
      eased => {
        basket.lightForward = mix(from, target, eased);
        basket.draw();
      },
      ease.inOut,
    );
  }

  /** Counts all of the first group, a beat, then on through the second. */
  async countAll(pace: number, onEach?: (count: number) => void): Promise<void> {
    const { clock, sounds, speaker, things } = this.player;
    const items = things.counted;
    things.unlight();
    for (const [i, item] of items.entries()) {
      const count = i + 1;
      if (i && item.side !== items[i - 1].side) await clock.wait(320);
      things.light(item, count);
      things.hop(item);
      sounds.bell(count);
      things.makeSound(item);
      onEach?.(count);
      // A slow voice does not hold up the counting for long.
      await Promise.all([Promise.race([speaker.count(count), clock.wait(pace + 250)]), clock.wait(pace)]);
    }
  }

  /** The numbers fade, the two pools of light flow into one, and the total is said. */
  async altogether(total: Total, { fromTag, pause }: { fromTag: boolean; pause: number }): Promise<void> {
    const { app, cards, clock, litGround, sounds, speaker, things, totalCard } = this.player;
    await clock.wait(180);
    for (const item of things.items) item.node.classList.remove('has');
    app.classList.add('whole');
    sounds.bell(3);
    sounds.tone(784, 784, 0.7, 0.07, 'triangle', 0.12);
    const tag = fromTag ? this.find('tag').getBoundingClientRect() : null;
    cards.showTag(null);
    if (!totalCard.isShown) totalCard.show(total, tag);
    things.counted.forEach((item, k) => clock.after(260 + k * 40, () => things.hop(item, 16)));
    const { a, b, n } = total;
    const line = a && b ? speaker.say('right', total) : speaker.say('rightone', a ? total : { n });
    await Promise.all([litGround.join(620), line]);
    await clock.wait(pause);
  }

  /** After a miss the child counts them, one touch each. */
  async countTogether(): Promise<void> {
    const { clock, speaker, things, targets } = this.player;
    things.unlight();
    this.state.phase = 'touch';
    await this.touchEach(things.counted, null, () => speaker.say(MISSES[this.missesSaid++ % MISSES.length]));
    this.state.phase = 'reveal';
    speaker.clearCaption();
    await clock.wait(350);
    targets.clear();
    things.unlight();
  }

  /** The child touches each one, and it is counted aloud. Ends after the last one. */
  touchEach(items: Item[], cueLine: string | null, begin: () => Promise<void>): Promise<void> {
    const { cue, pointer, sounds, speaker, targets, things } = this.player;
    let count = 0;
    const showNext = () => {
      const next = items.find(item => !item.isMarked);
      if (next) things.hop(next);
    };
    return new Promise((resolve, reject) => {
      const touch = (item: Item) => {
        things.hop(item);
        things.makeSound(item);
        if (item.isMarked) return;
        count++;
        things.light(item, count);
        item.node.classList.remove('can');
        sounds.bell(count, 0.08);
        const said = speaker.count(count);
        if (count < items.length) return void said.catch(ignore);
        cue.clear();
        said.then(resolve, reject);
      };
      for (const item of items) targets.addForItem(item, () => touch(item));
      cue.set(cueLine, showNext);
      showNext();
      begin().catch(reject);
      pointer.focus(targets.all[0].node);
    });
  }

  /** Everyone returns to where the question found them. */
  async backAgain(items: Item[], placeBefore: (item: Item) => Whereabouts): Promise<void> {
    const { basket, camera, litGround, speaker, things, totalCard } = this.player;
    totalCard.hide();
    speaker.placeCaption();
    for (const item of items) item.at = placeBefore(item);
    camera.aim();
    await Promise.all([
      litGround.shine(0, 420),
      this.moveLight(0, 420),
      ...items.map(async item => {
        await things.go(item, 480);
        things.rest(item);
      }),
    ]);
    litGround.joined = 0;
    await basket.drop();
  }
}
