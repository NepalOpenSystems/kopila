import { SKIPPED } from '../cue.ts';
import { TracePad } from '../trace-pad.ts';
import type { PlayStep } from './index.ts';

/** The child draws over a letter, a number or a shape. */
export const trace: PlayStep = async (player, step) => {
  const { board, cue, speaker, state } = player;
  const pad = new TracePad(player, () => step.glyph![state.lang]);
  board.set([pad]);
  await speaker.sayAll(step.say);
  player.tracePad = pad;
  pad.begin();

  const result = await cue.turn(end => {
    state.phase = 'trace';
    pad.onTraced = () => {
      cue.clear();
      end();
    };
    cue.set(step.say[step.say.length - 1], step.hint, () => pad.showWhereToBegin());
  });
  player.tracePad = null;
  if (result === SKIPPED) return;
  pad.complete();
  await board.wellDone(null, 900);
};
