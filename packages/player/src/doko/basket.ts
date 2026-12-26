// The basket, which hangs from the eave on a rope that the guide holds.
import { dokoBack, dokoFront, poseDoko } from '../scene/doko-weave.ts';
import { ICONS } from '../scene/icons.ts';
import { ease, mix, prefersStill } from '../shared/clock.ts';
import { element, moveTo } from '../shared/page.ts';
import { Part } from './part.ts';

const radians = (degrees: number) => (degrees * Math.PI) / 180;

export class Basket extends Part {
  /** How far it is open: 0 down, 1 up. */
  lift = 0;
  /** In degrees. */
  tilt = 0;
  /** A reveal is running, so nothing else may move the basket. */
  isBusy = false;
  /** Where else it hangs: beside the guide at the start, or set aside in the sun at the end. */
  hangs: 'greeting' | 'end' | null = null;
  /** How far it is from its own place to there, from 0 to 1. */
  away = 0;
  /** How far the light has moved from under the basket to the lit row, from 0 to 1. */
  lightForward = 0;
  private squash = 0;
  private parts: Element[] = [];
  private cap: SVGElement | null = null;
  private drawnView = NaN;

  drawFirst(): void {
    this.find('dokoB').innerHTML = dokoBack();
    this.find('dokoArt').innerHTML = dokoFront();
    this.find('pull').innerHTML = ICONS.up;
    this.parts = [...document.querySelectorAll('.doko [data-part]')];
    this.cap = document.querySelector('[data-cap]');
  }

  reset(): void {
    this.isBusy = false;
    this.lift = this.tilt = this.squash = this.away = this.lightForward = 0;
    this.hangs = null;
  }

  /** The middle of the top, and the size. */
  private place(): { x: number; y: number; size: number } {
    const { view, lift, away } = this;
    const own = {
      x: view.dokoX,
      y: mix(view.dokoTop, view.dokoTopLifted, lift),
      size: mix(1, view.liftedSize, lift),
    };
    if (!this.hangs) return own;
    const there = this.hangs === 'end' ? view.end.doko : view.greeting;
    return {
      x: mix(own.x, there.x, away),
      y: mix(own.y, there.y - 192 * view.dokoUnit * there.size - lift * 52 * view.u, away),
      size: mix(own.size, there.size, away),
    };
  }

  draw(): void {
    if (!this.parts.length || !this.view) return;
    const at = this.place();
    const lift = Math.max(0, Math.min(1, this.lift));
    this.drawWeave(lift);
    this.drawPosition(at, lift);
    this.drawLight(at, lift);
    this.drawRope(at, lift);
  }

  private drawWeave(lift: number): void {
    const view = Math.round((0.17 - 0.37 * Math.min(1, lift * 1.1)) * 50) / 50;
    if (view === this.drawnView) return;
    this.drawnView = view;
    poseDoko(this.parts, view);
    this.cap!.style.display = view > 0.02 ? '' : 'none';
  }

  private drawPosition({ x, y, size }: { x: number; y: number; size: number }, lift: number): void {
    const { dokoUnit } = this.view;
    const stretch = `scale(${size * (1 + this.squash)},${size * (1 - this.squash)})`;
    const transform = `${moveTo(x - 130 * dokoUnit, y)} rotate(${this.tilt}deg) ${stretch}`;
    this.find('dokoB').style.transform = this.find('dokoF').style.transform = transform;
    this.find('dokoHit').style.transform = moveTo(x - 118 * dokoUnit, y - 4 * dokoUnit);
    // The tag hangs above the basket. When the basket is up, it slides on to the empty crown.
    const tagY = mix(-20 * dokoUnit, 34 * dokoUnit, Math.min(1, lift * 1.2));
    this.find('tag').style.transform = `translateY(${tagY}px)`;
  }

  /** Light spills from the rim to wherever the things are. */
  private drawLight(at: { x: number; y: number; size: number }, lift: number): void {
    const { view, lightForward } = this;
    const { u, dokoUnit } = view;
    const { litGround } = this.player;
    const isGreeting = this.hangs === 'greeting';
    const strength = this.player.isLastPicture ? 0 : Math.min(1, lift * 1.4);

    const rimY = at.y + 186 * dokoUnit * at.size;
    const rimHalf = 110 * dokoUnit * at.size;
    const rimX = at.x - this.tilt * 1.2 * u;
    let groundX = mix(at.x, litGround.middle || view.middle, lightForward);
    let groundY = mix(view.dokoY + 12 * u, view.litY - 8 * u, lightForward);
    const groundHalf = mix((116 + 26 * lift) * u, litGround.halfWidth || 150 * u, lightForward);
    if (isGreeting && this.away > 0.5) {
      groundY = Math.min(groundY, view.greeting.y + 14 * u);
      groundX = at.x;
    }
    const beam = this.find('beam');
    beam.style.opacity = String(strength);
    beam
      .querySelector('path')!
      .setAttribute(
        'd',
        `M${rimX - rimHalf} ${rimY}H${rimX + rimHalf}L${groundX + groundHalf} ${groundY}` +
          `Q${groundX} ${groundY + 34 * u} ${groundX - groundHalf} ${groundY}Z`,
      );

    const glow = this.find('glow');
    const glowX = isGreeting ? at.x : view.dokoX;
    const glowY = isGreeting ? mix(view.dokoY, view.greeting.y, this.away) : view.dokoY;
    glow.style.opacity = String(this.player.isLastPicture ? 0 : (0.3 + 0.7 * strength) * (1 - lightForward));
    glow.style.transform = `${moveTo(glowX - 165 * u, glowY - 50 * u)} scale(${0.88 + 0.16 * lift})`;
  }

  /** The rope runs from the basket, over the eave beam, to the guide's hand. */
  private drawRope({ x, y, size }: { x: number; y: number; size: number }, lift: number): void {
    const { player, view } = this;
    const { u, dokoUnit } = view;
    const { at: guide, art } = player.guide;
    if (!guide) return;
    const isFree = player.isLastPicture || player.isGreeting;
    const armAngle = isFree ? 0 : -104 + 66 * lift;
    const arm = this.find('guide').querySelector<HTMLElement>('.jArmR');
    if (arm) arm.style.transform = `rotate(${armAngle}deg)`;

    const beamY = view.eave - 6;
    const toBeam = player.isLastPicture ? '' : `M${x} ${y + 26 * dokoUnit * size}V${beamY}`;
    this.find('ropeA').setAttribute('d', toBeam);
    let toHand = '';
    if (!isFree) {
      const [shoulderX, shoulderY] = art.shoulder!;
      const reach = art.armLength!;
      const handX = guide.x + (shoulderX - reach * Math.sin(radians(armAngle))) * guide.size;
      const handY = guide.y + (shoulderY + reach * Math.cos(radians(armAngle))) * guide.size;
      const sideX = guide.x + art.ropeSide! * guide.size;
      toHand = `M${sideX} ${beamY}L${handX} ${handY}q${3 * u} ${10 * u} 0 ${20 * u}`;
    }
    this.find('ropeB').setAttribute('d', toHand);
  }

  /** Moves the basket, with the creak of its cane. */
  setLift(lift: number): void {
    this.player.sounds.creak(lift * this.view.travel);
    this.lift = lift;
    this.draw();
  }

  liftTo(target: number, ms = 640): Promise<void> {
    const from = this.lift;
    const tilt = this.tilt;
    const isStill = prefersStill();
    return this.player.moved(async () => {
      await this.player.clock.tween(
        isStill ? 160 : ms,
        (eased, t) => {
          const swing = isStill ? 0 : Math.sin(t * Math.PI * 2) * -1.6 * (1 - t);
          this.tilt = tilt * (1 - eased) + swing;
          this.setLift(mix(from, target, eased));
        },
        ease.lift,
      );
      this.tilt = 0;
      this.draw();
    });
  }

  async drop(): Promise<void> {
    const from = this.lift;
    const { tilt } = this;
    const { clock, sounds } = this.player;
    if (from < 0.01) {
      this.settle();
      return;
    }
    const { run } = clock;
    const isStill = prefersStill();
    await this.player.moved(async () => {
      try {
        await clock.tween(
          isStill ? 140 : 130 + 130 * Math.sqrt(from),
          eased => {
            this.tilt = tilt * (1 - eased);
            this.lift = from * (1 - eased);
            this.draw();
          },
          ease.fall,
        );
        sounds.thud();
        if (from > 0.25) this.splash();
        if (isStill) return;
        await clock.tween(
          210,
          (_, t) => {
            this.squash = Math.sin(t * Math.PI) * 0.035 * from;
            this.draw();
          },
          ease.linear,
        );
      } finally {
        if (run === clock.run) this.settle();
      }
    });
  }

  private settle(): void {
    this.lift = this.tilt = this.squash = 0;
    this.draw();
  }

  /** "I can be lifted": the rim rises a little and settles. */
  async rock(height = 12): Promise<void> {
    if (prefersStill()) {
      this.find('pull').animate([{ opacity: 1 }, { opacity: 0.35 }, { opacity: 1 }], { duration: 900 });
      return;
    }
    const { clock, sounds, pointer } = this.player;
    const isTaken = () => pointer.isLifting || this.isBusy || this.state.moving > 0;
    if (isTaken()) return;
    const rise = (height * Math.max(1, this.view.u * 0.8)) / this.view.travel;
    await clock.tween(
      620,
      (_, t) => {
        if (isTaken()) return;
        this.lift = Math.sin(Math.min(1, t * 1.5) * Math.PI) * rise;
        this.tilt = Math.sin(t * Math.PI * 2) * 1.3;
        this.draw();
      },
      ease.linear,
    );
    if (isTaken()) return;
    this.lift = this.tilt = 0;
    this.draw();
    sounds.tone(120, 60, 0.08, 0.12);
  }

  private splash(): void {
    if (prefersStill() || this.player.isLastPicture) return;
    const { u, dokoUnit } = this.view;
    const at = this.place();
    const y = at.y + 196 * dokoUnit * at.size;
    for (let i = 0; i < 10; i++) {
      const side = i % 2 ? 1 : -1;
      const x = at.x + side * (60 + i * 7) * u;
      const drop = element('drop');
      this.find('fx').append(drop);
      const flight = drop.animate(
        [
          { transform: moveTo(x, y), opacity: 0.9 },
          {
            transform: moveTo(x + side * (12 + i * 3) * u, y - (12 + (i % 4) * 6) * u),
            opacity: 0.9,
            offset: 0.45,
          },
          { transform: `${moveTo(x + side * (22 + i * 4) * u, y + 9 * u)} scale(.5)`, opacity: 0 },
        ],
        { duration: 380 + i * 14, easing: 'ease-out' },
      );
      flight.onfinish = () => drop.remove();
    }
  }
}
