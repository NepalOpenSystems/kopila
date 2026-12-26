// Lays out what a step shows: rows of a picture chart, a line of single pictures, or groups.
import type { PreparedCard, PreparedStep } from '@kopila/core';
import { element } from '../shared/page.ts';
import { GroupPiece, SoloPiece, type ItemPiece } from './pieces.ts';
import type { StepsPlayer } from './player.ts';

export type Row = { node: HTMLElement; groups: GroupPiece[]; items: ItemPiece[] };

/** The pictures above a question or a sentence. Touching one says what it is, and never answers a question. */
export function rowOfCards(player: StepsPlayer, cards: PreparedCard[]): Row {
  const node = element('row show');
  const isChart = cards.length > 1 && cards.every(card => card.label && card.count > 1);
  if (isChart) node.classList.add('chart');
  else if (cards.every(card => card.count === 1)) node.classList.add('line');

  const groups: GroupPiece[] = [];
  for (const card of cards) {
    if (!card.thing) {
      node.append(new SoloPiece(player, card).node);
      continue;
    }
    const group = new GroupPiece(player, card.thing, card.count, 0, card);
    for (const item of group.items) item.node.addEventListener('click', () => touch(player, item, card));
    groups.push(group);
    node.append(group.node);
  }
  const isRepeated = cards.every(card => card.count > 1 && card.thing === cards[0].thing);
  if (cards.length > 2 && !isChart && isRepeated) node.classList.add('apart');
  return { node, groups, items: groups.reduce<ItemPiece[]>((all, group) => all.concat(group.items), []) };
}

export function shownRow(player: StepsPlayer, step: PreparedStep): Row | null {
  return step.show.length ? rowOfCards(player, step.show) : null;
}

/** The groups that the child works with. */
export function rowOfGroups(player: StepsPlayer, { groups: sizes = [], thing }: PreparedStep, className = ''): Row {
  const node = element(`row ${className}`);
  const items: ItemPiece[] = [];
  const groups = sizes.map(size => {
    const group = new GroupPiece(player, thing!, size, items.length);
    items.push(...group.items);
    node.append(group.node);
    return group;
  });
  if (groups.length > 2) node.classList.add('apart');
  return { node, groups, items };
}

function touch(player: StepsPlayer, item: ItemPiece, card: PreparedCard): void {
  const { sounds, speaker, state } = player;
  if (state.phase === 'say') return speaker.voice.stop();
  item.hop();
  if (state.phase === 'busy') return;
  const { sound } = player.boot.pics[item.thing];
  if (sound) sounds.ofThings[sound]?.(0);
  speaker.sayAside(card.name, true);
}
