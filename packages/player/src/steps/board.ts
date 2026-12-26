// The board with the pictures, the tray with the buttons, and the moments that most steps share.
import type { PreparedLine } from '@kopila/core';
import { STEPS } from '../config.ts';
import { ICONS } from '../scene/icons.ts';
import { Gone } from '../shared/clock.ts';
import { button } from '../shared/page.ts';
import { fitCards } from './fit.ts';
import { Part } from './part.ts';
import type { Piece } from './pieces.ts';

type TrayKind = 'none' | 'next' | 'cards' | 'finish';
type Placed = { node: HTMLElement } | HTMLElement | null;

const nodeOf = (placed: { node: HTMLElement } | HTMLElement) => ('node' in placed ? placed.node : placed);

export class Board extends Part {
  /** Every piece made in this play, so that those on the page can change language. */
  private pieces: Piece[] = [];

  keep(piece: Piece): void {
    this.pieces.push(piece);
  }

  relabel(): void {
    for (const piece of this.pieces) if (piece.node.isConnected) piece.relabel();
  }

  private get board(): HTMLElement {
    return this.find('board');
  }

  /** Nothing to look at. A list of things to fetch does not count. */
  get isEmpty(): boolean {
    return !this.board.querySelector(':scope > :not(.mats)');
  }

  /** Puts these on the board, in place of whatever was there. */
  set(placed: Placed[]): void {
    this.board.innerHTML = '';
    for (const one of placed) if (one) this.board.append(nodeOf(one));
    this.player.app.toggleAttribute('data-empty', this.isEmpty);
    this.refit();
    this.board.querySelectorAll('.grp').forEach((group, i) => this.player.motion.rise(group, 16, 300 + i * 70));
  }

  setTray(kind: TrayKind, nodes: HTMLElement[] = []): void {
    const tray = this.find('tray');
    tray.innerHTML = '';
    this.player.app.setAttribute('data-tray', kind);
    tray.append(...nodes);
    this.refit();
  }

  clear(): void {
    this.pieces = [];
    this.board.innerHTML = '';
    this.setTray('none');
  }

  private refit(): void {
    this.player.layout.fit();
    this.player.layout.placeGuide();
    // A step still arranges its cards after this. When they end up as tall as the last step's, no resize is noticed.
    requestAnimationFrame(() => {
      if (!this.player.isGreeting) this.player.layout.placeGuide();
    });
  }

  /** Makes the cards in a strip, a pool or a line of places as large as fits. */
  fitCards(box: HTMLElement, count = box.children.length): void {
    fitCards(box, count, this.player.layout.view.u);
  }

  // ---- moments that steps share

  /** The round pink button. */
  nextButton(kind: 'next' | 'done' = 'next'): HTMLButtonElement {
    const node = button(`go ${kind === 'done' ? 'done' : ''}`, `<span>${ICONS.up}</span>`);
    node.setAttribute('aria-label', this.player.texts[kind]);
    return node;
  }

  /** Says the lines one after another. The button is there from the start: a tap skips a line, the last goes on. */
  async talkThrough(
    lines: (PreparedLine | null | undefined)[],
    { pause = STEPS.pauseBetweenLines, before }: { pause?: number; before?: (i: number) => void } = {},
  ): Promise<void> {
    const { clock, sounds, speaker, state } = this.player;
    const { run } = clock;
    const next = this.nextButton();
    let goOn: (() => void) | null = null;
    this.setTray('next', [next]);
    state.phase = 'say';
    next.onclick = () => {
      sounds.tap();
      if (goOn) goOn();
      else speaker.voice.stop();
    };
    for (const [i, line] of lines.entries()) {
      before?.(i);
      await speaker.say(line);
      await clock.wait(pause);
    }
    state.phase = 'next';
    next.classList.add('now');
    if (state.usesKeyboard) next.focus({ preventScroll: true });
    await new Promise<void>((resolve, reject) => {
      goOn = () => (run === clock.run ? resolve() : reject(new Gone()));
    });
    state.phase = 'busy';
  }

  chime(): void {
    const { clock, sounds } = this.player;
    [2, 4, 5].forEach((step, i) => clock.after(i * 95, () => sounds.bell(step)));
  }

  async wellDone(line: PreparedLine | null | undefined, pause = 650): Promise<void> {
    this.state.phase = 'busy';
    this.player.setFace('glad');
    this.chime();
    await this.player.speaker.say(line);
    await this.player.clock.wait(pause);
  }

  async notYet(line: PreparedLine | null | undefined): Promise<void> {
    this.state.phase = 'busy';
    this.player.setFace('shy');
    this.player.sounds.knock(0);
    await this.player.speaker.say(line);
    await this.player.clock.wait(200);
  }
}
