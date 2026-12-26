// The guide: where they stand in each picture, and how they walk from one to the next.
import { drawCharacter } from '../scene/drawings.ts';
import { ease, prefersStill } from '../shared/clock.ts';
import { moveTo, px } from '../shared/page.ts';
import { Part } from './part.ts';

/** Top left corner, and pixels for each unit of the drawing. */
type Place = { x: number; y: number; size: number };

export class Guide extends Part {
  /** Where the guide stands now. The basket asks, to tie its rope to the guide's hand. */
  at?: Place;

  get art() {
    return this.player.boot.guide.art;
  }

  drawFirst(): void {
    this.find('guide').innerHTML = drawCharacter(this.player.boot.guide.id);
  }

  /** Left, top and height. */
  private spot(): [number, number, number] {
    const { view } = this;
    const { u, w, wide } = view;
    if (this.player.isGreeting) {
      // Comes close to say hello, leaning on the wall.
      const height = Math.min((view.wallY - view.bar - 4 * u) / 0.6, wide ? view.h : 372 * u);
      const middle = wide ? w * 0.73 : w * 0.29 + (w - 360 * u) * 0.12;
      const [artW, artH] = this.art.size;
      const left = Math.max(0, middle - (height * artW) / artH / 2);
      return [left, view.wallY - height * 0.615, height];
    }
    if (this.player.isLastPicture) {
      const { guideX, guideH, hen } = view.end;
      return [guideX, hen - 12 * u - guideH, guideH];
    }
    return [view.guideX, view.horizon + 24 * u - view.guideH, view.guideH];
  }

  place(): void {
    const node = this.find('guide');
    const { isGreeting, app } = this.player;
    const [x, y, height] = this.spot();
    const [artW, artH] = this.art.size;
    node.classList.toggle('front', isGreeting);
    app.classList.toggle('greet', isGreeting);
    node.style.height = px(height);
    node.style.width = px((height * artW) / artH);
    node.style.transform = moveTo(x, y);
    this.at = { x, y, size: height / artH };
  }

  /** Walks from the first picture into the yard, and the basket with them. */
  async walkIn(): Promise<void> {
    const { basket, camera, clock } = this.player;
    const from = this.at!;
    camera.layOut();
    basket.draw();
    if (prefersStill()) {
      basket.hangs = null;
      basket.away = 0;
      basket.draw();
      return;
    }
    this.glide(from, 640);
    await clock.tween(
      640,
      eased => {
        basket.away = 1 - eased;
        basket.draw();
      },
      ease.inOut,
    );
    basket.hangs = null;
  }

  /** Walks to the last picture. */
  walkToEnd(): void {
    const from = this.at!;
    this.place();
    this.player.basket.draw();
    if (!prefersStill()) this.glide(from, 1000);
  }

  private glide(from: Place, ms: number): void {
    const to = this.at!;
    this.find('guide').animate(
      [{ transform: `${moveTo(from.x, from.y)} scale(${from.size / to.size})` }, { transform: moveTo(to.x, to.y) }],
      { duration: ms / this.player.clock.speed, easing: 'cubic-bezier(.4,.1,.2,1)' },
    );
  }
}
