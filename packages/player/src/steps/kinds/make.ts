import { quiet } from '../../shared/clock.ts';
import { element } from '../../shared/page.ts';
import { SKIPPED } from '../cue.ts';
import { draggable } from '../draggable.ts';
import type { ItemPiece } from '../pieces.ts';
import { rowOfGroups, shownRow } from '../rows.ts';
import type { PlayStep } from './index.ts';

/** The child puts as many things on the mat as were asked for, and then presses "done". */
export const make: PlayStep = async (player, step) => {
  const { board, clock, cue, motion, progress, settings, sounds, speaker, state } = player;
  const { items, node: row } = rowOfGroups(player, step, 'offer');
  const mat = element('mat');
  const target = step.target!;
  const done = board.nextButton('done');
  /** What is on the mat, and the empty place that each one left. */
  const holes = new Map<ItemPiece, HTMLElement>();
  const onMat = () => items.filter(item => holes.has(item));
  let misses = 0;

  board.set([shownRow(player, step), mat, row]);
  await speaker.sayAll(step.say);
  board.setTray('next', [done]);
  done.disabled = true;

  const move = (item: ItemPiece) => {
    if (state.phase !== 'make') return;
    cue.wait();
    sounds.tap();
    motion.glide(
      item.node,
      () => {
        const hole = holes.get(item);
        if (hole) {
          hole.replaceWith(item.node);
          holes.delete(item);
        } else {
          const left = element('it2 hole');
          item.node.replaceWith(left);
          mat.append(item.node);
          holes.set(item, left);
        }
      },
      380,
    );
    const n = holes.size;
    done.disabled = !n;
    done.classList.toggle('now', n > 0);
    if (misses > 1 && n) quiet(speaker.count(step.n![n]));
  };

  for (const item of items) {
    item.allowTouch(true);
    const otherSide = () => [{ node: holes.has(item) ? row : mat }];
    const drag = draggable(player, item.node, otherSide, () => move(item));
    item.node.onclick = () => {
      if (!drag.hasJustEnded) move(item);
    };
  }

  for (;;) {
    state.phase = 'make';
    const made = cue.turn<number>(end => {
      done.onclick = () => {
        cue.clear();
        end(holes.size);
      };
    });
    // A check gives no hint before the first try.
    const hint = step.check && !misses ? null : step.hint;
    cue.set(step.say[step.say.length - 1], hint, () => {
      motion.hop(items.find(item => !holes.has(item))?.node ?? done);
    });
    const n = await made;
    if (n === SKIPPED) return;

    progress.record(step, n === target, n);
    if (n === target) {
      done.disabled = true;
      for (const item of items) item.allowTouch(false);
      onMat().forEach((item, i) => setTimeout(() => item.hop(), i * 90));
      return board.wellDone(step.done, 800);
    }
    misses++;
    done.classList.remove('now');
    await board.notYet(step.wrong![n]);
    if (misses < settings.makeMissesBeforeWeShow) continue;

    // The guide puts it right, one at a time.
    await speaker.say(step.hint);
    state.phase = 'make';
    while (holes.size !== target) {
      const inside = onMat();
      move(inside.length < target ? items.find(item => !holes.has(item))! : inside[inside.length - 1]);
      await clock.wait(420);
    }
  }
};
