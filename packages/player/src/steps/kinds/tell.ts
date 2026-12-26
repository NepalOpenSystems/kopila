import { STEPS } from '../../config.ts';
import { TextPiece } from '../pieces.ts';
import { shownRow } from '../rows.ts';
import type { PlayStep } from './index.ts';

/** Someone talks, perhaps with pictures. */
export const tell: PlayStep = async (player, step) => {
  player.board.set([shownRow(player, step)]);
  await player.board.talkThrough(step.say);
};

/** Something to do away from the screen. There is more time between the lines. */
export const doTask: PlayStep = async (player, step) => {
  const { materials = [] } = step;
  const toFetch = () => materials.map(material => material[player.state.lang]).join(' · ');
  const list = materials.length ? new TextPiece(player, 'mats', toFetch) : null;
  player.board.set([shownRow(player, step), list]);
  await player.board.talkThrough(step.say, { pause: STEPS.pauseBetweenTasks });
};
