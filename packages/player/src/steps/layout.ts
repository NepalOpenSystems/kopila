// Draws the yard for this screen and puts the guide where there is room.
import { STEPS } from '../config.ts';
import { courtyard } from '../scene/courtyard.ts';
import { leafFrame } from '../scene/leaves.ts';
import { sunlight } from '../scene/sunlight.ts';
import { sunnyYard } from '../scene/sunny-yard.ts';
import { prefersStill } from '../shared/clock.ts';
import { moveTo, px } from '../shared/page.ts';
import { fitRow } from './fit.ts';
import { Part } from './part.ts';
import { layOut, type StepsView } from './view.ts';

export class Layout extends Part {
  view: StepsView = layOut(360, 640);

  layOut(): void {
    const { clientWidth, clientHeight } = this.player.app;
    if (!clientWidth || !clientHeight) return;
    const view = (this.view = layOut(clientWidth, clientHeight));
    const sizes = {
      s: view.u,
      bar: view.bar,
      wall: view.wallH,
      talk: view.captionH,
      panel: view.panelW,
      ibh: Math.max(46, Math.min(64, 48 * view.u)),
    };
    for (const [name, size] of Object.entries(sizes)) document.documentElement.style.setProperty(`--${name}`, px(size));
    this.player.app.toggleAttribute('data-wide', view.wide);
    this.find('bg').innerHTML = courtyard(view) + leafFrame(view);
    this.find('sun').innerHTML = sunlight(view);
    this.find('sunny').innerHTML = sunnyYard(view);
    this.fit();
    this.placeGuide(true);
  }

  /** Makes everything on the board as large as fits. */
  fit(): void {
    for (const row of this.find('board').querySelectorAll<HTMLElement>('.row')) fitRow(row, this.view.u);
    this.player.ties.draw();
  }

  placeGuide(snap = false): void {
    const [artW, artH] = this.player.boot.guideSize;
    const { x, y, height } = this.player.isGreeting ? this.greetingSpot() : this.playingSpot();
    const width = (height * artW) / artH;
    if (!this.player.isGreeting) this.find('talk').style.paddingLeft = px(width + 16 * this.view.u);
    const { style } = this.find('guide');
    style.width = px(width);
    style.height = px(height);
    style.transition = snap || prefersStill() ? 'none' : '';
    style.transform = moveTo(x, y);
  }

  /** Behind the low wall, in the middle. */
  private greetingSpot() {
    const { w, h, wide, u, bar, wallY } = this.view;
    const height = Math.min((wallY - bar - 4 * u) / 0.6, wide ? h : 392 * u);
    const [artW, artH] = this.player.boot.guideSize;
    return { x: w / 2 - (height * artW) / artH / 2, y: wallY - height * 0.615, height };
  }

  /** Beside the caption: small next to pictures, large when the board is empty. */
  private playingSpot() {
    const { u, w, bar, wide } = this.view;
    const top = this.player.app.getBoundingClientRect().top;
    const foot = this.find('talk').getBoundingClientRect().bottom - top - 4 * u;
    const alone = Math.min(foot - bar - 10 * u, (wide ? 330 : 300) * u);
    const wanted = this.player.board.isEmpty ? alone : (wide ? 200 : 150) * u;
    // A wide guide is drawn smaller, so that the caption keeps its room.
    const [artW, artH] = this.player.boot.guideSize;
    const height = Math.min(wanted, (w * STEPS.guideShare * artH) / artW);
    return { x: 8 * u, y: foot - height, height };
  }
}
