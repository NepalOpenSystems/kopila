import { askToChoose } from '../choosing.ts';
import { shownRow } from '../rows.ts';
import type { PlayStep } from './index.ts';

/** A question with cards to choose from. */
export const choose: PlayStep = async (player, step) => {
  player.board.set([shownRow(player, step)]);
  await player.speaker.sayAll(step.say);
  await askToChoose(player, step, step.options!);
};
