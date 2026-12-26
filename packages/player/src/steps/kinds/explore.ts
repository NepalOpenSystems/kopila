import { quiet } from '../../shared/clock.ts';
import { element } from '../../shared/page.ts';
import { SKIPPED } from '../cue.ts';
import { draggable } from '../draggable.ts';
import { frame } from '../pictures.ts';
import { ItemPiece } from '../pieces.ts';
import type { PlayStep } from './index.ts';

type Place = 'inside' | 'outside';

/** Something to try out. There is one model so far: a thing goes in or out of a container. */
export const explore: PlayStep = async (player, step) => {
  const { board, clock, cue, motion, pictures, sounds, speaker, state } = player;
  const { container, thing, start, goal } = step.settings!;
  const { back, front } = player.boot.pics[container];

  const outside = element('spot out');
  const inside = element('spot box');
  // The thing stands between the two halves of the container.
  inside.append(
    element('half', back ? frame(back) : pictures.ofThing(container)),
    element('half front', front ? frame(front) : ''),
  );
  const thingPiece = new ItemPiece(player, thing, 0);
  const { node } = thingPiece;
  node.classList.add('can', 'pet');
  const yard = element('inout');
  yard.append(outside, inside, node);

  let place = start as Place;
  const put = (where: Place) => {
    place = where;
    node.setAttribute('data-at', where);
  };
  put(place);
  board.set([yard]);
  await speaker.sayAll(step.say);
  quiet(speaker.say(step.ask));

  const result = await cue.turn(end => {
    state.phase = 'explore';
    const move = (where: Place) => {
      if (place === where) return;
      cue.wait();
      sounds.tap();
      motion.glide(node, () => put(where), 460);
      if (where !== goal) return;
      cue.clear();
      clock.after(520, end);
    };
    const other = () => (place === 'inside' ? 'outside' : 'inside');
    const drag = draggable(
      player,
      node,
      () => [{ node: place === 'inside' ? outside : inside }],
      () => move(other()),
    );
    node.onclick = () => {
      if (!drag.hasJustEnded) move(other());
    };
    cue.set(step.ask, step.hint, () => thingPiece.hop());
  });
  if (result !== SKIPPED) await board.wellDone(step.finding);
};
