import { writeNumber, type PreparedCard, type PreparedLine, type PreparedStep } from '@kopila/core';
import { ignore, quiet } from '../../shared/clock.ts';
import { element } from '../../shared/page.ts';
import { askToChoose } from '../choosing.ts';
import type { ItemPiece } from '../pieces.ts';
import type { StepsPlayer } from '../player.ts';
import { rowOfGroups, shownRow } from '../rows.ts';
import type { PlayStep } from './index.ts';

const ANSWERS = 3;

/** Some things go away, by themselves or by the child's hand, and then: how many are left? */
export const takeaway: PlayStep = async (player, step) => {
  const { board, clock, cue, motion, sounds, speaker, state } = player;
  const row = rowOfGroups(player, step);
  const mat = element('mat small');
  const gone = new Set<ItemPiece>();
  board.set([shownRow(player, step), row, mat]);
  await speaker.sayAll(step.say);
  if (!step.check) quiet(speaker.say(step.ask));

  /** The thing fades where it was, and a copy glides to the mat. */
  const takeAway = (item: ItemPiece): Promise<void> => {
    gone.add(item);
    item.allowTouch(false);
    sounds.rustle(gone.size);
    const copy = element('it2 there', item.node.innerHTML, 'span');
    mat.append(copy);
    motion.glideFrom(item.node.getBoundingClientRect(), copy, 480);
    item.node.classList.add('gone');
    return speaker.count(step.n![gone.size]);
  };

  if (step.help === 'show') {
    state.phase = 'busy';
    for (let i = 1; i <= step.take!; i++) {
      await clock.wait(350);
      await takeAway(row.items[row.items.length - i]);
    }
    await clock.wait(500);
  } else {
    await cue.turn(end => {
      state.phase = 'touch';
      const touch = (item: ItemPiece) => {
        cue.wait();
        if (gone.has(item) || gone.size >= step.take!) return item.hop();
        const said = takeAway(item);
        if (gone.size < step.take!) return void quiet(said);
        cue.clear();
        for (const other of row.items) other.allowTouch(false);
        said.then(end, ignore);
      };
      for (const item of row.items) {
        item.allowTouch(true);
        item.node.onclick = () => touch(item);
      }
      cue.set(step.say[step.say.length - 1], step.hint, () => row.items.find(item => !gone.has(item))?.hop());
    });
  }
  if (!step.ask) return board.wellDone(null, 700);

  await askToChoose(player, step, answersFor(player, step), async () => {
    // Another play begins with another of the replies.
    step.missed!.push(step.missed!.shift()!);
    const left = row.items.filter(item => !gone.has(item));
    for (const [i, item] of left.entries()) {
      item.setCount(i + 1);
      item.hop();
      await speaker.count(step.n![i + 1]);
      await clock.wait(90);
    }
  });
};

/** Numbers around the right one. Its place among them changes from step to step. */
function answersFor(player: StepsPlayer, { id, left = 0, n = {}, missed = [] }: PreparedStep): PreparedCard[] {
  const { digits } = player.lesson;
  const place = (id.length + left) % ANSWERS;
  const numbers = Array.from({ length: ANSWERS }, (_, i) => left - place + i).filter(number => number >= 0);
  return numbers.map(number => {
    const spoken = (n[number] || n[left])!;
    const text: PreparedLine = {
      by: 'guide',
      face: null,
      // A number that no line says is only shown.
      silent: !n[number],
      en: { ...spoken.en, text: writeNumber(number, digits.en) },
      ne: { ...spoken.ne, text: writeNumber(number, digits.ne) },
    };
    const right = number === left;
    return { id: `n${number}`, count: 1, text, right, reply: right ? null : missed[0] };
  });
}
