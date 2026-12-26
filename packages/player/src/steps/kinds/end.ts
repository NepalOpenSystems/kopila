import { rowOfCards } from '../rows.ts';
import type { PlayStep } from './index.ts';

/** The last picture, in the sun. */
export const end: PlayStep = async (player, step) => {
  const { app, board, clock, find, motion, progress, speaker, state } = player;
  progress.finish();
  app.classList.add('sunout');
  app.setAttribute('data-end', '');
  const cards = [...step.show];
  if (step.thing) cards.push({ thing: step.thing, count: step.groups?.[0] ?? 1, name: null });
  board.setTray('finish');
  board.set([cards.length ? rowOfCards(player, cards) : null]);
  board.chime();

  const finish = find('finish');
  for (const line of step.say) {
    state.phase = 'say';
    await speaker.say(line);
    await clock.wait(420);
    if (finish.hidden) {
      finish.hidden = false;
      motion.fadeIn(finish, 400);
    }
  }
  finish.hidden = false;
  state.phase = 'end';
};
