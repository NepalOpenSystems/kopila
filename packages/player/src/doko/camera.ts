// The camera, for wide screens: the scene keeps to the space beside the number cards while they are up, and to the
// middle of the window when they are away. With the total beside it, the lit row and its card both fit.
import { ease, mix, prefersStill } from '../shared/clock.ts';
import { px } from '../shared/page.ts';
import { layOut } from './view.ts';
import { Part } from './part.ts';
import { courtyard } from '../scene/courtyard.ts';
import { leafFrame } from '../scene/leaves.ts';
import { sunlight } from '../scene/sunlight.ts';
import { sunnyYard } from '../scene/sunny-yard.ts';

export class Camera extends Part {
  /** Stays beside the cards even while they are away, because they are about to come back. */
  staysAside = false;
  private frame = 0;

  /** Lays the whole scene out for the size of the screen. */
  layOut(): void {
    const { app } = this.player;
    this.player.view = layOut(app.clientWidth, app.clientHeight);
    this.setSizes();
    this.drawYard();
    this.player.weather.resize();
    this.aim(true);
    this.player.speaker.refit();
  }

  private setSizes(): void {
    const { view } = this;
    const { u, w, h, wide, bar } = view;
    const { style } = document.documentElement;
    const set = (name: string, value: number) => style.setProperty(name, px(value));
    set('--s', u);
    set('--dk', view.dokoUnit);
    set('--it', view.thingSize);
    set('--bar', bar);
    set('--wall', view.wallH);
    set('--ibh', Math.max(48, Math.min(64, 48 * u)));
    this.player.app.toggleAttribute('data-wide', wide);

    const cards = this.find('cards').style;
    const place = (left: number, top: number, width: number, height: number) => {
      cards.left = px(left);
      cards.top = px(top);
      cards.width = px(width);
      cards.height = px(height);
    };
    if (wide) {
      const width = view.panelW - 34;
      const height = Math.min(h - bar - 40, width * 0.92);
      place(view.sceneW + 6, bar + (h - bar - height) * 0.55, width, height);
      set('--num', Math.min(74, height * 0.29));
    } else {
      const width = Math.min(w - 20 * u, 400 * u);
      place((w - width) / 2, h - 168 * u, width, 158 * u);
      set('--num', 52 * u);
    }
    this.find('finish').style.left = wide ? px(view.sceneW - 10) : '0';
  }

  /** On a wide screen the yard is drawn wider than the window, so the whole picture can slide. */
  private drawYard(): void {
    const { view } = this;
    const { spare } = view;
    const yard = {
      ...view,
      w: view.w + spare,
      doorX: view.doorX + spare,
      wash: view.wash && view.wash + spare,
      tapX: view.tapX && view.tapX + spare,
    };
    this.find('bg').innerHTML = `<div id="yard" style="left:${-spare}px">${courtyard(yard)}</div>${leafFrame(view)}`;
    this.find('sun').innerHTML = sunlight(view);
    this.find('sunny').innerHTML = sunnyYard(view);
  }

  /** Slides to where the camera should be now, or jumps there with `snap`. */
  aim(snap = false): void {
    cancelAnimationFrame(this.frame);
    const { view } = this;
    const from = view.pan;
    const to = this.target();
    if (snap || prefersStill() || Math.abs(to - from) < 1) {
      if (snap || to !== from) this.setPan(to);
      return;
    }
    const began = performance.now();
    const length = (this.player.isLastPicture ? 1000 : 560) / this.player.clock.speed;
    const step = (now: number) => {
      if (view !== this.view) return;
      const t = Math.min(1, Math.max(0, (now - began) / length));
      this.setPan(mix(from, to, ease.inOut(t)));
      if (t < 1) this.frame = requestAnimationFrame(step);
    };
    step(began);
  }

  private target(): number {
    const { player, view } = this;
    const staysPut = !view.wide || player.isGreeting || player.isLastPicture || this.staysAside;
    if (staysPut || player.cards.areShown) return 0;
    let middle = view.w / 2;
    if (this.state.isLit && player.things.counted.length) {
      const half = player.litGround.row().halfWidth;
      middle = Math.min(middle, view.w - 16 - player.totalCard.width - 26 * view.u - half);
    }
    return Math.max(0, middle - (view.middle - view.pan));
  }

  private setPan(pan: number): void {
    const { player, view } = this;
    const change = pan - view.pan;
    view.pan = pan;
    view.middle += change;
    view.dokoX += change;
    view.guideX += change;
    this.find('yard').style.transform = `translateX(${pan}px)`;
    player.speaker.placeCaption();
    player.guide.place();
    player.things.placeAll();
    player.basket.draw();
    player.totalCard.place();
  }
}
