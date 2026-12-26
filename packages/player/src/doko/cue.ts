// After a quiet while, the guide says it once more and shows where to touch.
import type { NumberValues } from '@kopila/core';
import { quiet } from '../shared/clock.ts';
import { Part } from './part.ts';

type Hint = { say: string | null; show: () => void; values?: NumberValues };

const LOOK_AGAIN = 2000;
/** After this many spoken nudges it only shows, and half as often. */
const SPOKEN_NUDGES = 3;

export class Cue extends Part {
  private hint: Hint | null = null;
  private timer = 0;
  private nudges = 0;

  set(say: string | null, show: () => void, values?: NumberValues): void {
    this.hint = { say, show, values };
    this.wait();
  }

  clear(): void {
    this.hint = null;
    this.stop();
  }

  stop(): void {
    clearTimeout(this.timer);
  }

  /** The child did something, so the quiet while starts again. */
  wait(): void {
    this.stop();
    this.nudges = 0;
    if (this.hint && !document.hidden) this.schedule(this.quietTime);
  }

  show(): void {
    this.hint?.show();
  }

  repeat(): void {
    if (!this.hint?.say) return;
    this.hint.show();
    quiet(this.player.speaker.say(this.hint.say, this.hint.values));
  }

  private get quietTime(): number {
    return this.player.settings.nudgeAfterSeconds * 1000;
  }

  private schedule(ms: number): void {
    this.timer = this.player.clock.after(ms, () => this.nudge());
  }

  private nudge(): void {
    if (document.hidden) return;
    const { speaker, pointer } = this.player;
    if (!this.hint || speaker.voice.isBusy || pointer.isLifting) return this.schedule(LOOK_AGAIN);
    this.nudges++;
    this.hint.show();
    if (this.nudges <= SPOKEN_NUDGES && this.hint.say) quiet(speaker.say(this.hint.say, this.hint.values));
    this.schedule(this.quietTime * (this.nudges <= SPOKEN_NUDGES ? 1 : 2));
  }
}
