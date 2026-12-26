import { quiet } from '../../shared/clock.ts';
import { element } from '../../shared/page.ts';
import { SKIPPED } from '../cue.ts';
import type { GroupPiece } from '../pieces.ts';
import { rowOfGroups } from '../rows.ts';
import type { PlayStep } from './index.ts';

/** The child sends one group after another on to a mat, and all of them are counted there. */
export const join: PlayStep = async (player, step) => {
  const { board, cue, motion, pictures, sounds, speaker, state } = player;
  const row = rowOfGroups(player, step);
  const mat = element('mat');
  const into = step.show[0]?.thing;
  if (into) mat.append(element('into', pictures.ofThing(into)));
  board.set([mat, row]);
  await speaker.sayAll(step.say);
  quiet(speaker.say(step.ask));

  const result = await cue.turn(end => {
    state.phase = 'touch';
    const sent = new Set<GroupPiece>();
    let isBusy = false;
    let counted = 0;
    const send = async (group: GroupPiece) => {
      if (isBusy || sent.has(group)) return;
      isBusy = true;
      sent.add(group);
      cue.wait();
      for (const item of group.items) item.allowTouch(false);
      for (const item of group.items) {
        item.setCount(++counted);
        sounds.tap();
        motion.glide(item.node, () => mat.append(item.node), 460);
        await speaker.count(step.n![counted]);
      }
      isBusy = false;
      if (sent.size < row.groups.length) return;
      cue.clear();
      end();
    };
    for (const group of row.groups) {
      for (const item of group.items) {
        item.allowTouch(true);
        item.node.onclick = () => quiet(send(group));
      }
    }
    cue.set(step.ask || step.say[step.say.length - 1], step.hint, () => {
      for (const group of row.groups) if (!sent.has(group)) motion.hop(group.node);
    });
  });
  if (result !== SKIPPED) await board.wellDone(step.done);
};
