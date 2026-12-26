// The rounds that lead to one question: `ready`, `watch`, `join` and `apart`.
import { ignore, quiet } from '../../shared/clock.ts';
import { numbersOf } from '../moves.ts';
import { askHowMany, type PlayRound } from './guess.ts';

/** The child counts one group by touching it, and then it goes under the basket. */
export const ready: PlayRound = async (player, round) => {
  const { clock, moves, speaker, state, targets, things } = player;
  state.phase = 'watch';
  await moves.everyoneIn(round);
  state.phase = 'touch';
  await moves.touchEach(things.items, round.say[0], () => speaker.say(round.say[0]));
  state.phase = 'watch';
  speaker.clearCaption();
  await clock.wait(250);
  targets.clear();
  await moves.sendIn(things.items);
  things.unlight();
  await askHowMany(player, round);
};

/** The guide sends both groups in. The child only lifts the basket. */
export const watch: PlayRound = async (player, round) => {
  const { basket, cards, clock, cue, moves, pointer, speaker, state, things } = player;
  const numbers = numbersOf(round);
  state.phase = 'watch';
  await moves.everyoneIn(round);

  const said = speaker.say(round.say[0], numbers);
  things.glow(things.in('a'), true);
  await clock.wait(1250);
  things.glow(things.in('a'), false);
  things.glow(things.in('b'), true);
  await Promise.all([said, clock.wait(700)]);
  things.glow(things.items, false);

  await moves.sendIn(things.in('a'), { staysUp: true });
  await clock.wait(200);
  await moves.sendIn(things.in('b'));
  speaker.clearCaption();

  state.phase = 'lift';
  cards.allowLift(true);
  player.hold(true);
  cue.set('lift', () => basket.rock(12));
  quiet(basket.rock(12));
  speaker.say('lift').catch(ignore);
  pointer.focus(player.find('dokoHit'));
  await moves.untilLifted();
  await moves.openBasket();
  await moves.intoLight(things.items);
  await moves.countAll(520);
  await moves.altogether(numbers, { fromTag: false, pause: 300 });
  basket.isBusy = false;
};

/** The child sends both groups in, and then says how many there are. */
export const join: PlayRound = async (player, round) => {
  player.state.phase = 'watch';
  await player.moves.everyoneIn(round);
  await player.moves.gather(round);
  await askHowMany(player, round);
};

/** The two groups stay outside, or one stays in and one slips out again. */
export const apart: PlayRound = async (player, round) => {
  const { moves, speaker, state } = player;
  state.phase = 'watch';
  if (round.firstIn) await slipOut(player, round);
  else {
    await moves.everyoneIn(round);
    for (const line of round.say) await speaker.say(line, numbersOf(round));
  }
  await askHowMany(player, round);
};

/** They all go in, and the second group slips out again. */
const slipOut: PlayRound = async (player, round) => {
  const { basket, clock, moves, speaker, things } = player;
  moves.set(round);
  for (const item of things.items) item.at = 'in';
  if (basket.lift < 0.95) await basket.liftTo(1, 300);
  await Promise.all(things.items.map((item, k) => moves.enter(item, k, item.side === 'a')));
  await basket.drop();
  quiet(basket.liftTo(0.95, 220));
  await clock.wait(100);
  const leaving = things.in('b');
  for (const item of leaving) {
    item.at = 'home';
    things.stack(item);
  }
  const said = speaker.say(round.say[0]);
  await Promise.all(
    leaving.map(async (item, k) => {
      await clock.wait(k * 120);
      things.makeSound(item);
      await things.go(item, 560);
      things.rest(item);
    }),
  );
  await basket.drop();
  await said;
};
