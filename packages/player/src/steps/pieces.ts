// The pieces on the board: single things, groups of them, and cards. Each can write its words again in the other language.
import type { Both, PreparedCard } from '@kopila/core';
import { ICONS } from '../scene/icons.ts';
import { button, element } from '../shared/page.ts';
import type { StepsPlayer } from './player.ts';

export interface Piece {
  readonly node: HTMLElement;
  relabel(): void;
}

/** One thing standing in the yard. */
export class ItemPiece implements Piece {
  readonly node = button('it2');
  readonly thing: string;
  /** Its number once it has been counted, or 0. */
  count = 0;
  private readonly player: StepsPlayer;

  constructor(player: StepsPlayer, thing: string, variation: number) {
    this.player = player;
    this.thing = thing;
    this.node.innerHTML = `<span class="pic">${player.pictures.ofThing(thing, variation)}</span><span class="num"></span>`;
    this.relabel();
    player.board.keep(this);
  }

  setCount(n: number): void {
    this.count = n;
    this.node.classList.add('has');
    this.relabel();
  }

  /** The ring that says "touch me". */
  allowTouch(isAllowed: boolean): void {
    this.node.classList.toggle('can', isAllowed);
  }

  hop(): void {
    this.player.motion.hop(this.node);
  }

  relabel(): void {
    this.node.setAttribute('aria-label', this.player.pictures.thingName(this.thing));
    if (this.count) this.node.querySelector('.num')!.textContent = this.player.speaker.digits(this.count);
  }
}

/** Some things of one kind, perhaps with a label. */
export class GroupPiece implements Piece {
  readonly node = element('grp');
  readonly items: ItemPiece[] = [];
  readonly card?: PreparedCard;
  private readonly player: StepsPlayer;
  private readonly label?: Both;
  private readonly labelNode?: HTMLElement;

  constructor(player: StepsPlayer, thing: string, size: number, firstVariation = 0, card?: PreparedCard) {
    this.player = player;
    this.card = card;
    this.label = card?.label;
    this.node.dataset.size = String(size);
    if (player.boot.pics[thing].tight) this.node.classList.add('tight');
    const cells = element('cells');
    for (let i = 0; i < size; i++) {
      const item = new ItemPiece(player, thing, i + firstVariation);
      this.items.push(item);
      cells.append(item.node);
    }
    if (this.label) {
      this.labelNode = element('label');
      this.node.append(this.labelNode);
    }
    this.node.append(cells);
    this.relabel();
    player.board.keep(this);
  }

  relabel(): void {
    if (this.labelNode) this.labelNode.textContent = this.label![this.player.state.lang];
  }
}

/** A person, or words on a slate, among the things that a step shows. */
export class SoloPiece implements Piece {
  readonly node = element('grp solo');
  private readonly player: StepsPlayer;
  private readonly card: PreparedCard;

  constructor(player: StepsPlayer, card: PreparedCard) {
    this.player = player;
    this.card = card;
    this.relabel();
    player.board.keep(this);
  }

  relabel(): void {
    const { pictures } = this.player;
    const { who, text } = this.card;
    this.node.innerHTML = who
      ? `<span class="pic one">${pictures.ofPerson(who)}</span>`
      : `<span class="slate">${pictures.words(text!)}</span>`;
  }
}

/** A card with a picture, words, or both. */
export class CardPiece implements Piece {
  readonly node: HTMLButtonElement;
  readonly card: PreparedCard;
  /** It has found its place, so it can no longer be moved. */
  isDone = false;
  /** Put after the card's own face, for example the space inside a bin. */
  private readonly extra?: HTMLElement;
  private readonly player: StepsPlayer;

  constructor(player: StepsPlayer, card: PreparedCard, className = '', extra?: HTMLElement) {
    this.player = player;
    this.card = card;
    this.extra = extra;
    this.node = button(`cd ${className}`);
    this.relabel();
    player.board.keep(this);
  }

  relabel(): void {
    const { pictures } = this.player;
    const { thing, who, text } = this.card;
    this.node.classList.toggle('both', Boolean((thing || who) && text));
    this.node.innerHTML = `<span class="in">${pictures.card(this.card)}</span><span class="pip">${ICONS.up}</span>`;
    this.node.setAttribute('aria-label', pictures.cardName(this.card));
    if (this.extra) this.node.append(this.extra);
  }

  /** Held up after the first tap. */
  pickUp(isUp: boolean): void {
    this.node.classList.toggle('up', isUp);
  }

  /** Shown as the right one, after too many misses. */
  point(isPointedAt: boolean): void {
    this.node.classList.toggle('here', isPointedAt);
  }

  hop(): void {
    this.player.motion.hop(this.node.firstElementChild!);
  }

  /** Says what is on the card: its words, or the name of its picture. */
  hear(isBrief = true): void {
    const { text, name } = this.card;
    this.player.speaker.sayAside(text && !text.silent ? text : name, isBrief);
  }
}

/** One of the places in an `order` step. */
export class SlotPiece implements Piece {
  readonly node = button('slot', '<small></small>');
  private readonly player: StepsPlayer;
  private readonly place: number;

  constructor(player: StepsPlayer, place: number) {
    this.player = player;
    this.place = place;
    this.relabel();
    player.board.keep(this);
  }

  relabel(): void {
    const n = this.player.speaker.digits(this.place);
    this.node.firstElementChild!.textContent = n;
    this.node.setAttribute('aria-label', this.player.texts.place.replace('{n}', n));
  }
}

/** A line of plain text, such as the things to fetch before an activity. */
export class TextPiece implements Piece {
  readonly node: HTMLElement;
  private readonly write: () => string;

  constructor(player: StepsPlayer, className: string, write: () => string) {
    this.node = element(className);
    this.write = write;
    this.relabel();
    player.board.keep(this);
  }

  relabel(): void {
    this.node.textContent = this.write();
  }
}
