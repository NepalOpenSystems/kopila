// Weather is the only progress bar: the rain thins with every round, and the sun is out at the end.
import { DOKO } from '../config.ts';
import { prefersStill } from '../shared/clock.ts';
import { Part } from './part.ts';

/** `speed` also sets how long a drop looks, and `end` how far down the yard it lands. */
type Drop = { x: number; y: number; speed: number; end: number };

const ON_WALL = 'rgba(70,116,124,.34)';
const ON_GROUND = 'rgba(214,236,234,.36)';

export class Weather extends Part {
  private readonly canvas = this.find<HTMLCanvasElement>('rain');
  private readonly pen = this.canvas.getContext('2d')!;
  private drops: Drop[] = [];
  /** How hard it rains now, and how hard it should rain. */
  private level = 0;
  private wanted = 0;
  private frame = 0;
  private lastFrame = 0;

  /** Sets the sky for a round: "open", or a round's id. */
  showFor(roundId: string): void {
    const done = this.progressAt(roundId);
    const isOver = done >= 1;
    if (roundId === 'open') this.set(DOKO.rain.atStart);
    else this.set(isOver ? 0 : Math.max(DOKO.rain.least, 1 - done * DOKO.rain.clearing));
    this.find('sun').style.opacity = String(isOver ? 1 : done * 0.3);
    this.player.app.classList.toggle('sunout', isOver);
  }

  private progressAt(roundId: string): number {
    const rounds = this.player.lesson.rounds.filter(round => !round.tieBreak);
    const isTieBreak = this.player.roundCalled(roundId)?.tieBreak;
    const index = isTieBreak ? rounds.length - 2 : rounds.findIndex(round => round.id === roundId);
    return index < 0 ? 0 : index / (rounds.length - 1);
  }

  resize(): void {
    const { w, h } = this.view;
    this.canvas.width = w;
    this.canvas.height = h;
    const count = Math.round(Math.min(170, (w * h) / 5200));
    this.drops = Array.from({ length: count }, () => ({
      x: Math.random() * w * 1.1,
      y: Math.random() * h,
      speed: 0.75 + Math.random() * 0.5,
      end: 0.35 + Math.random() * 0.62,
    }));
    this.draw(0);
  }

  onHold(): void {
    this.playSound();
    if (!this.state.isHeld) this.wake();
  }

  /** A hidden page is silent. */
  hush(): void {
    this.player.sounds.rain(0);
  }

  playSound(): void {
    this.player.sounds.rain(this.state.isHeld ? 0 : this.wanted);
  }

  private set(level: number): void {
    this.wanted = level;
    this.playSound();
    this.wake();
  }

  private wake(): void {
    if (prefersStill()) {
      this.level = this.wanted;
      this.draw(0);
    } else if (!this.frame && !this.state.isHeld) {
      this.lastFrame = performance.now();
      this.frame = requestAnimationFrame(now => this.tick(now));
    }
  }

  private tick(now: number): void {
    const passed = Math.min(40, now - this.lastFrame);
    this.lastFrame = now;
    this.level += (this.wanted - this.level) * (this.wanted ? 0.02 : 0.07);
    if (Math.abs(this.wanted - this.level) < 0.005) this.level = this.wanted;
    this.draw(passed);
    const goesOn = !this.state.isHeld && (this.level > 0.01 || this.wanted > 0.01);
    this.frame = goesOn ? requestAnimationFrame(next => this.tick(next)) : 0;
  }

  private draw(passed: number): void {
    const { pen, view } = this;
    pen.clearRect(0, 0, view.w, view.h);
    if (this.level < 0.01) return;
    pen.lineCap = 'round';
    const falling = this.drops.length * this.level;
    for (let i = 0; i < falling; i++) this.drawDrop(this.drops[i], passed);
  }

  private drawDrop(drop: Drop, passed: number): void {
    const { pen, view } = this;
    const { u, w, h, horizon } = view;
    const top = view.eave + 8 * u;
    const floor = horizon + (h - horizon) * drop.end;
    drop.y += passed * 0.62 * drop.speed * u;
    drop.x -= passed * 0.06 * drop.speed * u;
    if (drop.y > floor) {
      const ring = (drop.y - floor) / (60 * u);
      if (ring > 1) {
        drop.y = top - Math.random() * 60;
        drop.x = Math.random() * w * 1.08;
      } else {
        pen.strokeStyle = `rgba(214,236,234,${0.34 * (1 - ring)})`;
        pen.lineWidth = 1.4 * u;
        pen.beginPath();
        pen.ellipse(drop.x, floor, (3 + 9 * ring) * u, (1 + 3 * ring) * u, 0, 0, 7);
        pen.stroke();
      }
    } else if (drop.y > top) {
      const length = (13 + 9 * drop.speed) * u;
      pen.strokeStyle = drop.y < horizon ? ON_WALL : ON_GROUND;
      pen.lineWidth = 1.5 * u * drop.speed;
      pen.beginPath();
      pen.moveTo(drop.x, Math.max(top, drop.y - length));
      pen.lineTo(drop.x - length * 0.09, drop.y);
      pen.stroke();
    }
  }
}
