import { ignore, quiet } from '../../shared/clock.ts';
import { SKIPPED } from '../cue.ts';
import type { ItemPiece } from '../pieces.ts';
import { rowOfGroups, shownRow } from '../rows.ts';
import type { PlayStep } from './index.ts';

/** The child touches each thing, and it is counted aloud. */
export const count: PlayStep = async (player, step) => {
  const { board, cue, sounds, speaker, state } = player;
  const row = rowOfGroups(player, step);
  if (player.boot.pics[step.thing!].tight) row.node.classList.add('oneline');
  board.set([shownRow(player, step), row]);
  await speaker.sayAll(step.say);
  quiet(speaker.say(step.ask));

  const result = await cue.turn(end => {
    state.phase = 'touch';
    let counted = 0;
    const touch = (item: ItemPiece) => {
      cue.wait();
      item.hop();
      if (item.count) return sounds.tap();
      item.setCount(++counted);
      item.allowTouch(false);
      sounds.bell(counted - 1, 0.07);
      const said = speaker.count(step.n![counted]);
      if (counted < row.items.length) return void quiet(said);
      cue.clear();
      said.then(end, ignore);
    };
    for (const item of row.items) {
      item.allowTouch(true);
      item.node.onclick = () => touch(item);
    }
    cue.set(step.ask || step.say[step.say.length - 1], step.hint, () => row.items.find(item => !item.count)?.hop());
  });
  if (result !== SKIPPED) await board.wellDone(step.done);
};
