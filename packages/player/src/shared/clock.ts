// Time in the players. Every wait can be cancelled: when the lesson moves on, `cancel` ends whatever was still running.
import { matchesMedia } from './page.ts';

/** Thrown inside work that was cancelled. It is not an error. */
export class Gone {}

export const mix = (from: number, to: number, t: number) => from + (to - from) * t;

export type Easing = (t: number) => number;
export const ease = {
  out: t => 1 - Math.pow(1 - t, 3),
  inOut: t => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2),
  fall: t => t * t,
  linear: t => t,
  /** A heavy start and a soft stop. */
  lift: t => 1 - Math.pow(1 - t, 3) * (1 + 1.4 * t),
} satisfies Record<string, Easing>;

/** The child's device asks for less movement. */
export const prefersStill = () => matchesMedia('(prefers-reduced-motion: reduce)');

export class Clock {
  /** Changes whenever everything is cancelled. */
  run = 0;
  speed = 1;

  cancel(): void {
    this.run++;
  }

  /** Stops here if the work that began in `run` has been cancelled. */
  guard(run: number): void {
    if (run !== this.run) throw new Gone();
  }

  wait(ms: number): Promise<void> {
    const { run } = this;
    return new Promise((resolve, reject) => {
      this.after(ms, () => (run === this.run ? resolve() : reject(new Gone())));
    });
  }

  /** A plain timer that is not cancelled with the rest. */
  after(ms: number, action: () => void): number {
    return window.setTimeout(action, ms / this.speed);
  }

  /** Calls `draw` on every frame with the eased time and the plain time, both from 0 to 1. */
  tween(ms: number, draw: (eased: number, t: number) => void, easing: Easing = ease.out): Promise<void> {
    const { run } = this;
    const began = performance.now();
    const length = ms / this.speed;
    return new Promise((resolve, reject) => {
      const frame = (now: number) => {
        if (run !== this.run) return reject(new Gone());
        const t = length <= 0 ? 1 : Math.min(1, Math.max(0, (now - began) / length));
        draw(easing(t), t);
        if (t < 1) requestAnimationFrame(frame);
        else resolve();
      };
      frame(began);
    });
  }
}

/** Lets work end quietly when it is cancelled. Real errors still show. */
export function quiet(work: Promise<unknown>): Promise<unknown> {
  return work.catch(error => {
    if (!(error instanceof Gone)) throw error;
  });
}

/** Lets work end however it ends. */
export const ignore = () => {};
