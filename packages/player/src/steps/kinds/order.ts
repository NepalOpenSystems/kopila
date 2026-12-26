import { ignore, quiet } from '../../shared/clock.ts';
import { element, touched } from '../../shared/page.ts';
import { SKIPPED } from '../cue.ts';
import { draggable } from '../draggable.ts';
import { CardPiece, SlotPiece } from '../pieces.ts';
import { shownRow } from '../rows.ts';
import { shuffled } from '../shuffle.ts';
import type { PlayStep } from './index.ts';

/** The child puts cards in order. The places fill from the first one on. */
export const order: PlayStep = async (player, step) => {
  const { board, clock, cue, lesson, motion, progress, settings, sounds, speaker, state } = player;
  const items = step.items!;
  const cards = shuffled(items, lesson.id + step.id + progress.plays).map(item => new CardPiece(player, item, 'chip'));
  const slots = items.map((_, i) => new SlotPiece(player, i + 1));
  const slotRow = element('slots');
  const pool = element('pool2');
  for (const [box, pieces] of [
    [slotRow, slots],
    [pool, cards],
  ] as const) {
    box.style.setProperty('--n', String(items.length));
    box.append(...pieces.map(piece => piece.node));
  }
  board.set([shownRow(player, step), slotRow, pool]);
  board.fitCards(pool);
  board.fitCards(slotRow);
  await speaker.sayAll(step.say);
  quiet(speaker.say(step.ask));

  const result = await cue.turn(end => {
    state.phase = 'order';
    let next = 0;
    let misses = 0;
    let held: CardPiece | null = null;
    let isBusy = false;
    const markNext = () => slots.forEach(({ node }, i) => node.classList.toggle('ready', i === next));

    const put = async (card: CardPiece) => {
      held?.pickUp(false);
      card.pickUp(false);
      held = null;
      for (const other of cards) other.point(false);
      if (card.card.id === items[next].id) {
        card.isDone = true;
        const slot = slots[next++].node;
        markNext();
        sounds.tap();
        const isLast = next === items.length;
        if (isLast) progress.record(step, !misses, 'order');
        const place = () => {
          card.node.classList.add('placed');
          slot.append(card.node);
        };
        await motion.glide(card.node, place, 380);
        board.chime();
        if (!isLast) return;
        cue.clear();
        clock.after(800, end);
        return;
      }
      misses++;
      progress.record(step, false, card.card.id);
      isBusy = true;
      motion.shake(card.node);
      await board.notYet(step.reply);
      state.phase = 'order';
      isBusy = false;
      if (misses < settings.missesBeforeWeShow) return;
      for (const other of cards) if (other.card.id === items[next].id) other.point(true);
    };

    for (const card of cards) {
      const openSlots = () => slots.slice(next);
      const drag = draggable(player, card.node, openSlots, () => {
        if (!isBusy && !card.isDone) put(card).catch(ignore);
      });
      card.node.onclick = () => {
        if (drag.hasJustEnded || isBusy || card.isDone) return;
        cue.wait();
        if (held === card) return void put(card).catch(ignore);
        held?.pickUp(false);
        held = card;
        card.pickUp(true);
        sounds.tap();
        card.hear();
      };
    }
    slots.forEach(({ node }, i) => {
      node.addEventListener('click', event => {
        if (touched(event, '.cd') || isBusy || i < next || !held) return;
        put(held).catch(ignore);
      });
    });
    markNext();
    // A check gives no hint before the end.
    cue.set(step.ask, step.check ? null : step.hint, () => {
      if (slots[next]) motion.hop(slots[next].node);
    });
  });
  if (result !== SKIPPED) await board.wellDone(null, 500);
};
