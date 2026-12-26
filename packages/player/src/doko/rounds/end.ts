// The last picture: the rain is over, the hen is back, and everyone stands in the sun.
import { ease, prefersStill, quiet } from '../../shared/clock.ts';
import type { PlayRound } from './guess.ts';

export const end: PlayRound = async (player, round) => {
  const { basket, camera, cards, clock, hen, litGround, moves, pointer, progress, speaker, state } = player;
  const { targets, things } = player;
  state.phase = 'end';
  progress.finish();
  targets.clear();
  things.unlight();
  cards.showTag(null);

  const isNew = !things.items.length;
  if (isNew) moves.set(round);
  for (const item of things.items) {
    item.at = 'end';
    item.node.classList.add('sun');
  }
  basket.hangs = 'end';
  hen.appear('far');
  camera.aim();

  const lift = basket.lift;
  const setBasketAside = (eased: number) => {
    basket.away = eased;
    basket.lift = lift * (1 - eased);
    basket.draw();
  };
  const arrivals = [
    litGround.shine(0, 500),
    clock.tween(prefersStill() ? 10 : 1100, setBasketAside, ease.inOut),
    hen.walk('far', 'end', 1500),
    ...things.items.map(async (item, k) => {
      if (isNew) return moves.enter(item, k + 4, true);
      await things.go(item, 1000);
      things.makeSound(item);
    }),
  ];
  await clock.wait(950);
  quiet(speaker.say(round.say[0]));
  await Promise.all(arrivals);

  basket.lightForward = 0;
  litGround.joined = 0;
  things.items.forEach((item, k) => {
    things.turn(item, k < things.items.length / 2 ? 1 : -1);
    setTimeout(() => {
      things.hop(item);
      things.makeSound(item);
    }, k * 110);
  });
  while (speaker.voice.isBusy) await clock.wait(120);
  await clock.wait(400);

  const finish = player.find('finish');
  finish.hidden = false;
  pointer.focus(player.find('again'));
  if (!prefersStill()) finish.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 400 });
  await speaker.say(round.say[1]);
};
