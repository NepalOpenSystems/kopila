// Touch. Every finger is followed by itself, and a touch counts when it ends near where it began.
// Only the basket can start a lift. Dragging a thing (or a group) on to the basket is the same as tapping it.
import { DOKO, TOUCH } from '../config.ts';
import { Gone, ignore, prefersStill, quiet } from '../shared/clock.ts';
import { capturePointer, touched } from '../shared/page.ts';
import { Part } from './part.ts';
import type { Item } from './things.ts';
import type { TouchTarget } from './touch-targets.ts';

/** One finger on the screen, and what it went down on. */
type Finger = {
  x: number;
  y: number;
  run: number;
  onBasket: boolean;
  card?: HTMLElement;
  target?: TouchTarget;
  /** What it carries, and where each one was. */
  carried?: { item: Item; x: number; y: number; size: number }[];
};

export class Pointer extends Part {
  private fingers = new Map<number, Finger>();
  /** The finger that is lifting the basket. */
  private lifting: Finger | null = null;
  private lastTouch = -Infinity;
  /** What happens when the child lifts the basket, or presses it. */
  private onLift: (() => void) | null = null;

  get isLifting(): boolean {
    return this.lifting !== null;
  }

  /** Browsers send a click after every touch. The touch has already been dealt with. */
  get hasJustTouched(): boolean {
    return performance.now() - this.lastTouch < TOUCH.ignoreClickAfter;
  }

  start(): void {
    const { app, sounds, cards, cue } = this.player;
    app.addEventListener('pointerdown', event => this.down(event));
    app.addEventListener('pointermove', event => this.move(event));
    app.addEventListener('pointerup', event => this.up(event));
    app.addEventListener('pointercancel', event => this.up(event));
    this.find('dokoHit').addEventListener('click', () => {
      if (this.hasJustTouched) return;
      sounds.turnOn();
      cue.wait();
      if (this.canLift) this.tryToLift();
    });
    this.find('cards').addEventListener('click', event => {
      const card = touched(event, '.card');
      if (!card || this.hasJustTouched) return;
      sounds.turnOn();
      cards.choose(Number(card.dataset.n));
    });
    document.addEventListener('keydown', event => {
      this.state.usesKeyboard = true;
      this.lastTouch = -Infinity;
      if (cards.moveFocus(event.key)) event.preventDefault();
    });
    document.addEventListener('contextmenu', event => {
      if (touched(event, '#hits, #dokoHit, #cards')) event.preventDefault();
    });
  }

  reset(): void {
    this.onLift = null;
    this.fingers.clear();
    this.lifting = null;
    this.player.app.classList.remove('dragging');
  }

  /** Ends when the child lifts the basket. */
  lifted(): Promise<void> {
    const { clock } = this.player;
    const { run } = clock;
    return new Promise((resolve, reject) => {
      this.onLift = () => (run === clock.run ? resolve() : reject(new Gone()));
    });
  }

  private get canLift(): boolean {
    const { basket, moves } = this.player;
    const { phase } = this.state;
    return !basket.isBusy && (phase === 'guess' || phase === 'lift' || (phase === 'make' && !moves.choosing));
  }

  /** There is something to find out: a number is chosen, or something is under the basket. */
  private get isReady(): boolean {
    const { cards, things } = this.player;
    if (this.state.phase === 'guess') return cards.chosen !== null;
    if (this.state.phase === 'make') return things.underBasket.length > 0;
    return true;
  }

  private tryToLift(): void {
    const { basket, cue } = this.player;
    if (!this.onLift || basket.isBusy) return;
    if (!this.isReady) return this.showWhatIsMissing();
    const reveal = this.onLift;
    this.onLift = null;
    basket.isBusy = true;
    cue.stop();
    reveal();
  }

  private showWhatIsMissing(): void {
    const { basket, cards, cue } = this.player;
    quiet(basket.rock(12));
    if (this.state.phase === 'guess') cards.nudge();
    else cue.show();
  }

  private isOverBasket(x: number, y: number): boolean {
    const box = this.find('dokoHit').getBoundingClientRect();
    return x > box.left - 12 && x < box.right + 12 && y > box.top - 12 && y < box.bottom + 12;
  }

  private down(event: PointerEvent): void {
    const { player } = this;
    this.state.usesKeyboard = false;
    player.sounds.turnOn();
    const node = touched(event, '#dokoHit, #hits button, .card');
    if (!node || event.button) return;
    const finger: Finger = {
      x: event.clientX,
      y: event.clientY,
      run: player.clock.run,
      onBasket: node.id === 'dokoHit',
    };
    if (node.dataset.n) {
      finger.card = node;
      node.classList.add('down');
    } else if (!finger.onBasket) {
      finger.target = player.targets.nearest(node, event.clientX, event.clientY);
    }
    this.fingers.set(event.pointerId, finger);
    capturePointer(player.app, event);
  }

  private move(event: PointerEvent): void {
    const finger = this.fingers.get(event.pointerId);
    if (!finger || finger.run !== this.player.clock.run) return;
    const dx = event.clientX - finger.x;
    const dy = event.clientY - finger.y;
    if (finger.target) this.carry(finger, finger.target, dx, dy);
    else if (finger.onBasket) this.pull(finger, dx, -dy);
  }

  private pull(finger: Finger, dx: number, up: number): void {
    const { basket, cue, app } = this.player;
    if (this.lifting && this.lifting !== finger) return;
    if (!this.lifting) {
      if (up <= TOUCH.liftStart || !this.canLift) return;
      this.lifting = finger;
      app.classList.add('dragging');
      cue.stop();
    }
    const { travel } = this.view;
    const pulled = Math.max(0, up / travel);
    // It gives a little at the top, and hardly moves while there is nothing to find out yet.
    const beyond = pulled > 1 ? 1 + (pulled - 1) * 0.06 : pulled;
    const stuck = (12 / travel) * (1 - Math.exp(-Math.max(0, up) / 24));
    basket.tilt = prefersStill() ? 0 : Math.max(-5, Math.min(5, dx * 0.05));
    basket.setLift(Math.min(this.isReady ? beyond : stuck, 1.05));
  }

  private carry(finger: Finger, target: TouchTarget, dx: number, dy: number): void {
    const { basket, things } = this.player;
    if (target.isGone || basket.isBusy) return;
    if (!finger.carried) {
      const isFree = target.items.every(item => !item.mover && item.at === 'home');
      if (Math.hypot(dx, dy) < TOUCH.dragStart || !isFree || prefersStill()) return;
      finger.carried = target.items.map(item => {
        item.mover = finger;
        item.node.style.zIndex = '45';
        return { item, x: item.x, y: item.y, size: item.size };
      });
    }
    for (const { item, x, y, size } of finger.carried) {
      if (item.mover === finger) things.put(item, x + dx, y + dy, size);
    }
  }

  private up(event: PointerEvent): void {
    const finger = this.fingers.get(event.pointerId);
    if (!finger) return;
    this.fingers.delete(event.pointerId);
    this.lastTouch = performance.now();
    finger.card?.classList.remove('down');
    for (const { item } of finger.carried ?? []) if (item.mover === finger) item.mover = null;
    if (finger.run !== this.player.clock.run) return;

    const ended = event.type === 'pointerup';
    const isTap = ended && Math.hypot(event.clientX - finger.x, event.clientY - finger.y) <= TOUCH.tapSlip;
    if (this.lifting === finger) this.letGo(ended);
    else if (finger.onBasket) {
      if (!isTap) return;
      this.player.cue.wait();
      if (this.canLift) this.tryToLift();
    } else if (finger.card) {
      if (isTap) this.player.cards.choose(Number(finger.card.dataset.n));
    } else if (finger.target) {
      const wasUnderBasket = finger.target.item?.at === 'in';
      const isMeant = isTap || (ended && (wasUnderBasket || this.isOverBasket(event.clientX, event.clientY)));
      if (isMeant) finger.target.press();
      for (const { item } of finger.carried ?? []) if (!item.mover) this.sendBack(item);
    }
  }

  private letGo(ended: boolean): void {
    const { basket, app, cue } = this.player;
    this.lifting = null;
    app.classList.remove('dragging');
    if (ended && this.isReady && basket.lift > DOKO.liftEnough) return this.tryToLift();
    const { isReady } = this;
    quiet(basket.drop());
    if (!isReady) this.showWhatIsMissing();
    cue.wait();
  }

  private sendBack(item: Item): void {
    const { things } = this.player;
    things
      .go(item, 260)
      .then(() => {
        if (!item.mover) things.rest(item);
      })
      .catch(ignore);
  }

  /** Moves the focus along with the lesson, for a child or a grown-up who uses the keyboard. */
  focus(node: HTMLElement | undefined): void {
    if (!this.state.usesKeyboard || !node || this.player.panel.isOpen) return;
    setTimeout(() => node.focus({ preventScroll: true }), 60);
  }
}
