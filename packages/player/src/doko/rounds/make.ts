// The child puts things under the basket until there are as many as the tag says.
import { DOKO } from '../../config.ts';
import { quiet } from '../../shared/clock.ts';
import type { FullRound } from '../moves.ts';
import type { DokoPlayer } from '../player.ts';
import type { Item } from '../things.ts';
import type { PlayRound } from './guess.ts';

const CLOSING_PAUSE = 500;

export const make: PlayRound = async (player, round) => {
  const { basket, cards, moves, settings, speaker, state, things } = player;
  const target = round.target!;
  let misses = 0;
  state.phase = 'watch';
  await moves.everyoneIn(round);
  cards.showTag(target);
  quiet(speaker.say(round.say[0], { t: target }));

  for (;;) {
    const chosen = await choose(player, round, misses);
    const n = chosen.length;
    const others = things.items.filter(item => item.at !== 'in');
    basket.isBusy = true;
    setAside(others, true);
    await moves.openBasket();
    await moves.intoLight(chosen);
    await moves.countAll(480);
    if (n === target) break;

    misses++;
    const line = n < target ? round.more || 'more' : round.fewer || 'fewer';
    await speaker.say(line, { n, t: target });
    if (misses >= settings.makeMissesBeforeWeShow) {
      await putRight(player, target);
      break;
    }
    things.unlight();
    setAside(others, false);
    await moves.backAgain(chosen, () => 'in');
    basket.isBusy = false;
  }

  const { a, b } = things.countedGroups();
  await moves.altogether({ a: a.length, b: b.length, n: target }, { fromTag: true, pause: CLOSING_PAUSE });
  basket.isBusy = false;
};

/** Those who were not chosen stand in the shade. */
function setAside(items: Item[], isAside: boolean): void {
  for (const item of items) item.node.classList.toggle('off', isAside);
}

/** After the last miss the guide puts it right, one at a time, counting, and the story goes on. */
async function putRight(player: DokoPlayer, target: number): Promise<void> {
  const { camera, clock, sounds, speaker, things } = player;
  speaker.clearCaption();
  await clock.wait(250);
  while (things.counted.length !== target) {
    const needsMore = things.counted.length < target;
    const outside = things.at('home');
    const item = needsMore
      ? (outside.find(other => other.side === 'b') ?? outside[0])
      : things.counted[things.counted.length - 1];
    things.light(item, null);
    setAside([item], false);
    item.at = needsMore ? 'count' : 'home';
    things.makeSound(item);
    camera.aim();
    await Promise.all([...things.counted, ...(needsMore ? [] : [item])].map(other => things.go(other, 520)));
    const { counted } = things;
    counted.forEach((other, k) => things.light(other, k + 1));
    things.hop(counted[counted.length - 1]);
    sounds.bell(counted.length);
    await Promise.all([speaker.count(counted.length), clock.wait(600)]);
    if (!needsMore) setAside([item], true);
  }
}

/** Lets the child put things in and take them out. Returns those inside when the basket is lifted. */
async function choose(player: DokoPlayer, round: FullRound, misses: number): Promise<Item[]> {
  const { basket, cards, clock, cue, moves, pointer, sounds, speaker, state, targets, things } = player;
  const { run } = clock;
  const [line] = round.say;
  const target = round.target!;
  moves.choosing = 0;
  cards.chosen = null;
  state.phase = 'make';
  targets.clear();

  const refresh = () => {
    cards.allowLift(things.underBasket.length > 0 && !moves.choosing);
    for (const item of things.items) {
      item.node.classList.toggle('can', item.at === 'home');
      targets.nameItem(item);
      item.target?.node.classList.toggle('deep', item.at === 'in' && things.spot(item).isBehind);
    }
  };
  const hint = () => {
    const inside = things.underBasket.length;
    if (inside === target) return void basket.rock(12);
    const next = things.at(inside < target ? 'home' : 'in')[0];
    if (next) things.hop(next);
  };

  const move = async (item: Item) => {
    const isGoingIn = item.at === 'home';
    moves.choosing++;
    cards.allowLift(false);
    things.makeSound(item);
    cue.set(line, hint, { t: target });
    item.mover = {};
    if (basket.lift < 0.9) await basket.liftTo(1, 220);
    clock.guard(run);
    item.at = isGoingIn ? 'in' : 'home';
    const others = things.at('in').filter(other => other !== item && !other.mover);
    await Promise.all([things.go(item, 440), ...others.map(other => things.go(other, 260))]);
    moves.choosing--;
    if (misses > 1 && things.underBasket.length) quiet(speaker.count(things.underBasket.length));
    if (moves.choosing) return;
    await basket.drop();
    if (!moves.choosing) refresh();
  };

  return new Promise((resolve, reject) => {
    for (const item of things.items) {
      targets.addForItem(item, () => {
        if (basket.isBusy || state.phase !== 'make' || item.mover) return;
        if (item.at === 'home' && things.underBasket.length >= DOKO.room) {
          things.hop(item, 6);
          sounds.knock(0);
          return;
        }
        move(item).catch(reject);
      });
    }
    refresh();
    cue.set(line, hint, { t: target });
    hint();
    pointer.focus(targets.all[0].node);
    pointer.lifted().then(() => {
      const inside = things.underBasket;
      moves.endQuestion();
      resolve(inside);
    }, reject);
  });
}
