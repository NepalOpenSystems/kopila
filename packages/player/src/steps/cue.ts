// What happens when the child does nothing for a while: say it once more, with the hint, and show where to touch.
// After that a small arrow leads on, because nobody should be stuck.
import type { PreparedLine } from '@kopila/core';
import { ICONS } from '../scene/icons.ts';
import { Gone, quiet } from '../shared/clock.ts';
import { button } from '../shared/page.ts';
import { Part } from './part.ts';

/** What `turn` gives when the child took the small arrow. */
export const SKIPPED = Symbol('skipped');

const MOST_NUDGES = 4;
const SPOKEN_NUDGES = 2;

type Line = PreparedLine | null | undefined;

export class Cue extends Part {
  private timer?: number;
  private nudges = 0;
  private nudge: (() => void) | null = null;
  private skip: (() => void) | null = null;

  /** Starts waiting. `show` points at what to touch. */
  set(line: Line, hint: Line, show: () => void): void {
    this.clear();
    this.nudges = 0;
    this.nudge = () => {
      const { panel, speaker } = this.player;
      if (document.hidden || panel.isOpen) return;
      this.nudges++;
      show();
      if (this.nudges <= SPOKEN_NUDGES && !speaker.voice.isBusy) {
        quiet(speaker.say(this.nudges === 1 ? line || hint : hint || line));
      }
      if (this.nudges >= SPOKEN_NUDGES) this.offerToSkip();
    };
    this.wait();
  }

  /** The child did something, so the wait begins again. Each nudge waits longer than the one before. */
  wait(): void {
    clearTimeout(this.timer);
    if (!this.nudge || this.nudges >= MOST_NUDGES) return;
    const ms = this.player.settings.nudgeAfterSeconds * 1000 * (this.nudges + 1);
    this.timer = this.player.clock.after(ms, () => {
      this.nudge?.();
      this.wait();
    });
  }

  clear(): void {
    clearTimeout(this.timer);
    this.nudge = null;
    this.player.app.querySelector('#skip')?.remove();
  }

  forgetTurn(): void {
    this.clear();
    this.skip = null;
  }

  /** The child's turn. `begin` sets it up, and calls `end` when the child has done it. */
  turn<T = void>(begin: (end: (result: T) => void) => void): Promise<T | typeof SKIPPED> {
    const { clock } = this.player;
    const { run } = clock;
    return new Promise((resolve, reject) => {
      const end = (result: T | typeof SKIPPED) => {
        this.skip = null;
        if (run === clock.run) resolve(result);
        else reject(new Gone());
      };
      this.skip = () => {
        this.clear();
        end(SKIPPED);
      };
      begin(end);
    });
  }

  private offerToSkip(): void {
    const { app, texts } = this.player;
    if (!this.skip || app.querySelector('#skip')) return;
    const arrow = button('', `<span>${ICONS.up}</span>`);
    arrow.id = 'skip';
    arrow.setAttribute('aria-label', texts.next);
    arrow.onclick = () => this.skip?.();
    app.append(arrow);
  }
}
