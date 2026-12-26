import { ignore, quiet } from '../../shared/clock.ts';
import { element } from '../../shared/page.ts';
import { SKIPPED } from '../cue.ts';
import { draggable } from '../draggable.ts';
import { CardPiece } from '../pieces.ts';
import { shownRow } from '../rows.ts';
import { shuffled } from '../shuffle.ts';
import type { PlayStep } from './index.ts';

/** The child puts each card into the bin where it belongs. */
export const sort: PlayStep = async (player, step) => {
  const { board, clock, cue, lesson, motion, progress, settings, sounds, speaker, state } = player;
  const items = shuffled(step.items!, lesson.id + step.id + progress.plays);
  const cards = items.map(item => new CardPiece(player, item, 'chip'));
  const pool = element('pool2');
  pool.style.setProperty('--n', String(cards.length));
  pool.append(...cards.map(card => card.node));

  const bins = step.bins!.map(card => {
    const inside = element('hold', '', 'span');
    return { piece: new CardPiece(player, card, 'bin', inside), inside };
  });
  const binPieces = bins.map(bin => bin.piece);
  const binRow = element('bins');
  binRow.style.setProperty('--n', String(bins.length));
  binRow.append(...binPieces.map(bin => bin.node));

  board.set([shownRow(player, step), pool, binRow]);
  board.fitCards(pool);
  await speaker.sayAll(step.say);
  quiet(speaker.say(step.ask));

  const result = await cue.turn(end => {
    state.phase = 'sort';
    const misses: Record<string, number> = {};
    let held: CardPiece | null = null;
    let isBusy = false;
    let waiting = cards.length;

    const put = async (card: CardPiece, bin: CardPiece) => {
      held?.pickUp(false);
      card.pickUp(false);
      held = null;
      for (const { node } of binPieces) node.classList.remove('ready', 'here');
      const id = card.card.id!;
      const isRight = card.card.bin === bin.card.id;
      progress.record(step, isRight, `${id}-${bin.card.id}`);
      if (isRight) {
        card.isDone = true;
        card.node.disabled = true;
        sounds.rustle(1);
        const { inside } = bins.find(({ piece }) => piece === bin)!;
        const drop = () => {
          card.node.classList.add('in-bin');
          inside.append(card.node);
        };
        await motion.glide(card.node, drop, 380);
        motion.hop(bin.node);
        board.chime();
        player.setFace('glad');
        if (--waiting) return;
        cue.clear();
        clock.after(700, end);
        return;
      }
      isBusy = true;
      motion.shake(card.node);
      misses[id] = (misses[id] ?? 0) + 1;
      await board.notYet(step.reply);
      card.hear();
      state.phase = 'sort';
      isBusy = false;
      if (misses[id] < settings.missesBeforeWeShow) return;
      for (const other of binPieces) if (other.card.id === card.card.bin) other.point(true);
    };

    for (const card of cards) {
      const drag = draggable(
        player,
        card.node,
        () => binPieces,
        bin => {
          if (!isBusy && !card.isDone) put(card, bin).catch(ignore);
        },
      );
      card.node.onclick = () => {
        if (drag.hasJustEnded || isBusy || card.isDone) return;
        cue.wait();
        held?.pickUp(false);
        held = card;
        card.pickUp(true);
        sounds.tap();
        card.hear();
        for (const { node } of binPieces) node.classList.add('ready');
      };
    }
    for (const bin of binPieces) {
      bin.node.onclick = () => {
        if (isBusy) return;
        cue.wait();
        if (held) return void put(held, bin).catch(ignore);
        bin.hop();
        bin.hear();
      };
    }
    cue.set(step.ask, step.hint, () => cards.find(card => !card.isDone)?.hop());
  });
  if (result !== SKIPPED) await clock.wait(400);
};
