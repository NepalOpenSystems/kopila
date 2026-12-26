// The question that most rounds end with: how many are under the basket?
import type { DokoRound } from '@kopila/core';
import { ignore, quiet } from '../../shared/clock.ts';
import { numbersOf, type FullRound } from '../moves.ts';
import type { DokoPlayer } from '../player.ts';
import type { Item } from '../things.ts';

const CLOSING_PAUSE = 300;

/** Asks until the answer is right, or until the guide shows it after the last miss. */
export async function askHowMany(player: DokoPlayer, round: FullRound): Promise<void> {
  const { basket, camera, cards, clock, moves, progress, settings, state, things, totalCard } = player;
  const numbers = numbersOf(round);
  const { a, b, n } = numbers;
  const placesBefore = new Map(things.items.map(item => [item, item.at]));
  let ask = round.ask!;

  for (state.attempt = 1; ; state.attempt++) {
    const guess = await question(player, round, ask, state.attempt > 1);
    if (round.scored) progress.record(round.id, guess, n);
    await moves.openBasket();

    if (guess === n) {
      await moves.intoLight(things.items);
      await moves.countAll(round.scored ? 450 : 520);
      await moves.altogether(numbers, { fromTag: true, pause: CLOSING_PAUSE });
      break;
    }
    if (state.attempt >= settings.missesBeforeWeShow) {
      // The total's card fills as each one is counted.
      cards.showTag(null);
      await moves.intoLight(things.items);
      totalCard.show(numbers);
      totalCard.fill(0);
      await moves.countAll(520, count => totalCard.fill(count));
      totalCard.filled();
      await moves.altogether(numbers, { fromTag: false, pause: CLOSING_PAUSE });
      break;
    }

    if (b && (guess === a || guess === b)) await nameTheOtherGroup(player, guess === a ? 'a' : 'b', guess);
    await moves.intoLight(things.items);
    cards.showTag(null);
    await moves.countAll(480);
    await clock.wait(150);
    await moves.countTogether();
    camera.staysAside = true;
    await moves.backAgain(things.items, item => placesBefore.get(item)!);
    basket.isBusy = false;
    ask = b ? 'ask' : 'howmany';
  }
  basket.isBusy = false;
}

/** Shows the cards and waits until the child lifts the basket. Returns the number on its tag. */
async function question(player: DokoPlayer, round: FullRound, ask: string, needsHelp: boolean): Promise<number> {
  const { cards, clock, cue, moves, pointer, speaker, state, targets, things } = player;
  const numbers = numbersOf(round);
  state.phase = 'guess';
  cards.ask();
  cards.allowLift(false);
  cards.draw();
  cards.show(true);
  targets.clear();
  if (round.touch || needsHelp) letTouch(player, needsHelp || round.touch === 'aloud');

  player.hold(true);
  const show = () => {
    cards.nudge();
    if (needsHelp) things.items.forEach((item, k) => clock.after(k * 260, () => things.hop(item, 8)));
  };
  cue.set(ask, show, numbers);
  speaker.say(ask, numbers).catch(ignore);
  pointer.focus(cards.first());
  await moves.untilLifted();
  cards.show(false);
  cards.stopFlying();
  player.find('tag').style.opacity = '';
  return cards.chosen!;
}

/** A child may touch each one while thinking. Touching never chooses an answer. */
function letTouch(player: DokoPlayer, aloud: boolean): void {
  const { basket, sounds, speaker, targets, things } = player;
  let count = 0;
  const touch = (item: Item) => {
    if (basket.isBusy) return;
    things.hop(item, 9);
    if (item.isMarked) return;
    count++;
    things.light(item, count, !aloud);
    if (aloud) {
      sounds.bell(count, 0.08);
      quiet(speaker.count(count));
    } else {
      sounds.tap();
      things.makeSound(item);
    }
  };
  for (const item of things.ordered) {
    targets.addForItem(item, () => touch(item));
    item.node.classList.remove('can');
  }
}

/** One group was taken for all of them: name it while they still stand apart. */
async function nameTheOtherGroup(player: DokoPlayer, named: 'a' | 'b', count: number): Promise<void> {
  const { clock, speaker, state, things } = player;
  const inside = things.at('in');
  for (const item of inside) item.at = 'home';
  await Promise.all(
    inside.map(async item => {
      await things.go(item, 460);
      things.rest(item);
    }),
  );
  state.isLit = false;
  speaker.placeCaption();
  const said = speaker.say('these', { a: count });
  const glow = (side: 'a' | 'b') => {
    things.glow(things.in(side), true);
    things.makeSound(things.in(side)[0]);
  };
  glow(named);
  await clock.wait(1250);
  glow(named === 'a' ? 'b' : 'a');
  await Promise.all([said, clock.wait(850)]);
  things.glow(things.items, false);
  speaker.clearCaption();
}

export type PlayRound = (player: DokoPlayer, round: DokoRound & FullRound) => Promise<void>;
