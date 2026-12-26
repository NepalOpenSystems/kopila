import type { PreparedPair } from '@kopila/core';
import { ignore, quiet } from '../../shared/clock.ts';
import { element } from '../../shared/page.ts';
import { SKIPPED } from '../cue.ts';
import { draggable } from '../draggable.ts';
import { CardPiece } from '../pieces.ts';
import { shownRow } from '../rows.ts';
import { shuffled } from '../shuffle.ts';
import type { PlayStep } from './index.ts';

type SideCard = { piece: CardPiece; node: HTMLElement; pair: string; side: 'a' | 'b' };

/** Two columns of cards. The child joins the ones that belong together, and a rope ties each pair. */
export const match: PlayStep = async (player, step) => {
  const { board, clock, cue, lesson, motion, progress, settings, sounds, speaker, state, ties } = player;
  const pairs = step.pairs!;
  const sideCard = (pair: PreparedPair, side: 'a' | 'b'): SideCard => {
    const piece = new CardPiece(player, pair[side], `side ${side}`);
    return { piece, node: piece.node, pair: pair.id, side };
  };
  const left = pairs.map(pair => sideCard(pair, 'a'));
  const right = shuffled(pairs, lesson.id + step.id + progress.plays).map(pair => sideCard(pair, 'b'));
  const cards = [...left, ...right];
  const box = element('pairs');
  for (const side of [left, right]) {
    const column = element('col');
    column.append(...side.map(card => card.node));
    box.append(column);
  }
  box.style.setProperty('--n', String(pairs.length));
  ties.clear();
  board.set([shownRow(player, step), box]);
  await speaker.sayAll(step.say);
  quiet(speaker.say(step.ask));

  // Words are said in full, the name of a picture quickly.
  const hear = ({ piece }: SideCard) => piece.hear(!piece.card.text);

  const result = await cue.turn(end => {
    state.phase = 'match';
    const misses: Record<string, number> = {};
    let held: SideCard | null = null;
    let isBusy = false;
    let waiting = pairs.length;
    const hold = (card: SideCard | null) => {
      held?.piece.pickUp(false);
      held = card;
      held?.piece.pickUp(true);
    };

    const join = async (first: SideCard, second: SideCard) => {
      hold(null);
      first.piece.pickUp(false);
      second.piece.pickUp(false);
      const isPair = first.pair === second.pair;
      progress.record(step, isPair, `${first.pair}-${second.pair}`);
      if (isPair) {
        for (const { piece } of [first, second]) {
          piece.isDone = true;
          piece.node.classList.add('yes');
          piece.point(false);
        }
        const [a, b] = first.side === 'a' ? [first, second] : [second, first];
        ties.add(a.node, b.node);
        board.chime();
        player.setFace('glad');
        waiting--;
        if (!waiting) cue.clear();
        hear(second);
        if (!waiting) clock.after(900, end);
        return;
      }
      isBusy = true;
      motion.shake(first.node);
      motion.shake(second.node);
      misses[first.pair] = (misses[first.pair] ?? 0) + 1;
      await board.notYet(step.reply);
      state.phase = 'match';
      isBusy = false;
      if (misses[first.pair] < settings.missesBeforeWeShow) return;
      for (const card of cards) if (card.pair === first.pair) card.piece.point(true);
    };

    for (const card of cards) {
      const others = () => (card.side === 'a' ? right : left).filter(other => !other.piece.isDone);
      const drag = draggable(player, card.piece.node, others, target => {
        if (!isBusy && !card.piece.isDone) join(card, target).catch(ignore);
      });
      card.node.onclick = () => {
        if (drag.hasJustEnded || isBusy || card.piece.isDone) return;
        cue.wait();
        if (held && held.side !== card.side) return void join(held, card).catch(ignore);
        hold(card);
        sounds.tap();
        hear(card);
      };
    }
    cue.set(step.ask, step.hint, () => {
      for (const { piece } of cards) if (!piece.isDone) piece.hop();
    });
  });
  if (result !== SKIPPED) await clock.wait(500);
};
