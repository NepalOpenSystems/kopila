import type { PreparedCard } from '@kopila/core';
import { element } from '../../shared/page.ts';
import { CardPiece, type ItemPiece } from '../pieces.ts';
import type { StepsPlayer } from '../player.ts';
import { shownRow, type Row } from '../rows.ts';
import type { PlayStep } from './index.ts';

/** Shows how something works, one card after another, and lights up the pictures that each card is about. */
export const example: PlayStep = async (player, step) => {
  const { board, motion, pictures, sounds } = player;
  const row = shownRow(player, step);
  const strip = element('strip');
  const cards: CardPiece[] = [];
  const lines = step.lines!;
  const light = row && lighter(player, row);
  board.set([row, strip]);
  player.setFace('warm');
  strip.style.setProperty('--n', String(Math.min(lines.length, 6)));

  const showCard = (card: PreparedCard) => {
    light?.(card);
    for (const { node } of cards) node.classList.remove('now');
    // The same card again only lights up again.
    let piece = cards.find(other => pictures.card(other.card) === pictures.card(card));
    if (!piece) {
      piece = addCard(player, card);
      cards.push(piece);
      strip.append(piece.node);
      strip.style.setProperty('--n', String(cards.length));
      board.fitCards(strip);
      sounds.tap();
      const small = { opacity: 0, transform: 'scale(.8)' };
      motion.animate(piece.node, [small, { opacity: 1, transform: 'none' }], 260);
    }
    piece.node.classList.add('now');
    piece.hop();
  };

  const spoken = lines.map(({ say, text, name }) => say || (text && !text.silent ? text : name));
  await board.talkThrough([...step.say, ...spoken], {
    before: i => {
      const card = lines[i - step.say.length];
      if (card) showCard(card);
    },
  });
};

function addCard(player: StepsPlayer, card: PreparedCard): CardPiece {
  const { speaker, state } = player;
  const piece = new CardPiece(player, card, 'ex');
  piece.node.onclick = () => {
    if (state.phase === 'say') return speaker.voice.stop();
    piece.hop();
    speaker.sayAside(card.say || card.text || card.name, false);
  };
  return piece;
}

/** A number lights up that many things. A picture lights up the next one like it. */
function lighter({ state }: StepsPlayer, row: Row): (card: PreparedCard) => void {
  const byThing: Record<string, ItemPiece[]> = {};
  /** Things that can be counted, and the number that the counting starts from, such as "10" on a bundle of ten. */
  const countable: ItemPiece[] = [];
  let base = 0;
  for (const { card, items } of row.groups) {
    (byThing[card!.thing!] ??= []).push(...items);
    if (items.length > 1) countable.push(...items);
    else if (card!.label) base += parseInt(card!.label.en, 10) || 0;
  }
  const used: Record<string, number> = {};
  let lit: ItemPiece[] | null = null;

  const chooseItems = ({ thing, text, number }: PreparedCard): ItemPiece[] | null => {
    const n = number?.[state.lang] ?? null;
    const same = thing ? byThing[thing] : undefined;
    if (thing && same) {
      const isAll = text && (n === null || n === same.length);
      used[thing] = isAll ? same.length : (used[thing] || 0) + 1;
      const isPart = used[thing] < same.length;
      const goesWithOther = lit?.[0] && lit[0].thing !== thing && !text;
      return [...same.slice(0, used[thing]), ...(isPart || goesWithOther ? (lit ?? []) : [])];
    }
    const isCount = !thing && n !== null && countable.length > 0 && n >= base && n <= base + countable.length;
    return isCount ? countable.slice(0, n - base) : null;
  };

  return card => {
    lit = chooseItems(card);
    row.node.classList.toggle('lighting', Boolean(lit));
    if (!lit) return;
    for (const item of row.items) {
      const isLit = lit.includes(item);
      if (isLit && !item.node.classList.contains('lit')) item.hop();
      item.node.classList.toggle('lit', isLit);
    }
  };
}
