// Cards to choose from. The first tap says a card and picks it up, the second chooses it.
import type { PreparedCard, PreparedStep } from '@kopila/core';
import { quiet } from '../shared/clock.ts';
import { SKIPPED } from './cue.ts';
import { CardPiece } from './pieces.ts';
import type { StepsPlayer } from './player.ts';

/** Asks until the right card is chosen. `onMiss` may help before the next try. */
export async function askToChoose(
  player: StepsPlayer,
  step: PreparedStep,
  options: PreparedCard[],
  onMiss?: () => Promise<void>,
): Promise<void> {
  const { app, board, cue, find, motion, progress, settings, speaker, state } = player;
  const cards = options.map(option => new CardPiece(player, option));
  const nodes = cards.map(card => card.node);
  board.setTray('cards', nodes);
  find('tray').style.setProperty('--n', String(cards.length));
  app.setAttribute('data-n', String(cards.length));
  nodes.forEach((node, i) => motion.rise(node, 24, 260 + i * 80));
  if (state.usesKeyboard) nodes[0].focus({ preventScroll: true });

  for (let misses = 0; ;) {
    const choice = pickOne(player, cards);
    const show = () => nodes.filter(node => !node.disabled).forEach(node => motion.hop(node));
    // A check gives no hint before the first try.
    cue.set(step.ask, step.check && !misses ? null : step.hint, show);
    quiet(speaker.say(step.ask));
    const chosen = await choice;
    if (chosen === SKIPPED) return;

    const { right, id, reply } = chosen.card;
    progress.record(step, Boolean(right), id);
    if (right) {
      for (const { node } of cards) {
        node.classList.add(node === chosen.node ? 'yes' : 'off');
        node.onclick = null;
      }
      return board.wellDone(reply || step.done, 700);
    }
    misses++;
    switchOff(chosen);
    motion.shake(chosen.node);
    await board.notYet(reply);
    await onMiss?.();
    if (misses < settings.missesBeforeWeShow) continue;
    for (const card of cards) {
      if (card.card.right) card.point(true);
      else switchOff(card);
    }
  }
}

function switchOff({ node }: CardPiece): void {
  node.disabled = true;
  node.classList.add('off');
}

function pickOne(player: StepsPlayer, cards: CardPiece[]): Promise<CardPiece | typeof SKIPPED> {
  const { cue, find, pictures, sounds, speaker, state } = player;
  return cue.turn<CardPiece>(end => {
    let held: CardPiece | null = null;
    state.phase = 'choose';
    for (const card of cards) {
      card.node.onclick = () => {
        if (card.node.disabled) return;
        cue.wait();
        held?.pickUp(false);
        if (held === card) {
          held = null;
          cue.clear();
          speaker.voice.stop();
          return end(card);
        }
        held = card;
        card.pickUp(true);
        sounds.tap();
        card.hop();
        find('live').textContent = `${pictures.cardName(card.card)} ${player.texts.picked}`;
        card.hear();
      };
    }
  });
}
