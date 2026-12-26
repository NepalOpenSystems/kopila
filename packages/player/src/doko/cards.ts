// The number cards, and the tag with the chosen number that hangs on the basket.
import { quiet, prefersStill } from '../shared/clock.ts';
import { element, escapeHtml, moveTo } from '../shared/page.ts';
import { Part } from './part.ts';

const SPRING = 'cubic-bezier(.3,.7,.3,1)';

export class Cards extends Part {
  /** The number that the child has chosen. */
  chosen: number | null = null;
  /** "Lift the basket" has been said for this question. */
  private hasAskedToLift = false;

  get areShown(): boolean {
    return !this.box.classList.contains('away');
  }

  private get box(): HTMLElement {
    return this.find('cards');
  }

  private get all(): HTMLButtonElement[] {
    return [...this.box.querySelectorAll<HTMLButtonElement>('.card')];
  }

  first(): HTMLElement {
    return this.all[0];
  }

  private face(n: number): string {
    const columns = n === 4 ? 2 : Math.min(3, n);
    const dots = `<span class="dots" style="--dc:${columns}">${'<i></i>'.repeat(n)}</span>`;
    return `<b lang="${this.state.lang}">${this.player.speaker.digits(n)}</b>${dots}`;
  }

  /** A new question: nothing is chosen yet. */
  ask(): void {
    this.chosen = null;
    this.hasAskedToLift = false;
    this.showTag(null);
  }

  draw(): void {
    const { texts, speaker, lesson } = this.player;
    const focused = (document.activeElement as HTMLElement | null)?.dataset?.n;
    this.box.setAttribute('aria-label', texts.cards);
    this.box.lang = this.state.lang;
    this.box.innerHTML = lesson.cards
      .map(n => {
        const name = escapeHtml(texts.card.replace('{n}', speaker.numberWord(n)));
        const tabIndex = n === (this.chosen || 1) ? 0 : -1;
        return (
          `<button type="button" class="card" data-n="${n}" tabindex="${tabIndex}" ` +
          `aria-pressed="${this.chosen === n}" aria-label="${name}">${this.face(n)}</button>`
        );
      })
      .join('');
    if (focused) this.box.querySelector<HTMLElement>(`[data-n="${focused}"]`)?.focus();
  }

  show(areShown: boolean): void {
    this.box.classList.toggle('away', !areShown);
    if (areShown) this.player.camera.staysAside = false;
    this.player.speaker.placeCaption();
    if (areShown) this.player.camera.aim();
  }

  showTag(n: number | null): void {
    const tag = this.find('tag');
    tag.hidden = !n;
    tag.style.opacity = '';
    if (n) tag.firstElementChild!.innerHTML = this.face(n);
    this.nameBasket();
  }

  /** The tag and the cards again, in the other language. */
  relabel(): void {
    this.draw();
    this.nameBasket();
    const tag = this.find('tag');
    const target = this.player.lesson.rounds.find(round => round.mode === 'make')?.target;
    const shown = this.chosen || target;
    if (!tag.hidden && shown) tag.firstElementChild!.innerHTML = this.face(shown);
  }

  private nameBasket(): void {
    const { texts, speaker } = this.player;
    const isSet = this.chosen && this.state.phase === 'guess';
    const name = isSet ? texts.dokoSet.replace('{n}', speaker.numberWord(this.chosen!)) : texts.doko;
    this.find('dokoHit').setAttribute('aria-label', name);
  }

  /** The pink ring appears when the basket may be lifted. */
  allowLift(isAllowed: boolean): void {
    const { phase } = this.state;
    this.find('dokoF').classList.toggle('canlift', isAllowed);
    this.find<HTMLButtonElement>('dokoHit').disabled = !(isAllowed || phase === 'guess' || phase === 'make');
  }

  /** The child chose a card. It flies to the basket as a tag, and can still be changed. */
  choose(n: number): void {
    const { player } = this;
    const { basket, cue, speaker } = player;
    if (this.state.phase !== 'guess' || basket.isBusy) return;
    if (this.chosen === n) {
      quiet(speaker.count(n));
      return;
    }
    const isFirst = !this.chosen;
    this.chosen = n;
    player.sounds.tap();
    this.drawChosen();
    this.find('hits').classList.add('tagged');
    this.fly(n, () => quiet(basket.rock(isFirst ? 12 : 6)));
    this.allowLift(true);
    cue.set('lift', () => basket.rock(12));
    quiet(this.askToLift(n));
  }

  private fly(n: number, onLanding: () => void): void {
    const { run } = this.player.clock;
    const tag = this.find('tag');
    const card = this.box.querySelector(`[data-n="${n}"]`)!;
    this.showTag(n);
    tag.style.opacity = '0';
    this.stopFlying();

    const width = 56 * this.view.u;
    const height = 60 * this.view.u;
    const middleOf = ({ left, top, width: w, height: h }: DOMRect) =>
      moveTo(left + w / 2 - width / 2, top + h / 2 - height / 2);
    const flying = element('fly', `<div class="face-card">${this.face(n)}</div>`);
    this.find('fx').append(flying);
    const flight = flying.animate(
      [
        { transform: `${middleOf(card.getBoundingClientRect())} scale(1.25)` },
        { transform: middleOf(tag.getBoundingClientRect()) },
      ],
      { duration: prefersStill() ? 1 : 260, easing: SPRING },
    );
    flight.onfinish = () => {
      if (!flying.isConnected) return;
      flying.remove();
      if (run !== this.player.clock.run || this.chosen !== n) return;
      tag.style.opacity = '';
      onLanding();
    };
  }

  stopFlying(): void {
    for (const flying of this.find('fx').querySelectorAll('.fly')) flying.remove();
  }

  /** Said once for each question, after the last card, however quickly they were changed. */
  private async askToLift(n: number): Promise<void> {
    const { speaker, clock } = this.player;
    const isStillChosen = () => this.state.phase === 'guess' && this.chosen === n;
    await speaker.count(n);
    if (!isStillChosen() || this.hasAskedToLift) return;
    await clock.wait(250);
    if (!isStillChosen() || speaker.voice.isBusy) return;
    await speaker.say('lift');
    this.hasAskedToLift = true;
  }

  private drawChosen(): void {
    for (const card of this.all) {
      const isChosen = Number(card.dataset.n) === this.chosen;
      card.setAttribute('aria-pressed', String(isChosen));
      card.tabIndex = isChosen || (!this.chosen && card.dataset.n === '1') ? 0 : -1;
    }
  }

  /** The cards hop one after another: choose one of these. */
  nudge(): void {
    const frames = prefersStill()
      ? [{ opacity: 1 }, { opacity: 0.5 }, { opacity: 1 }]
      : [{ transform: 'none' }, { transform: `translateY(${-9 * this.view.u}px)` }, { transform: 'none' }];
    this.all.forEach((card, i) => card.animate(frames, { duration: 380, delay: i * 90, easing: 'ease-in-out' }));
  }

  /** The arrow keys move between the cards. */
  moveFocus(key: string): boolean {
    const card = document.activeElement as HTMLElement | null;
    const step = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: 3, ArrowUp: -3 }[key];
    if (!step || !card?.classList.contains('card')) return false;
    const next = this.all[this.player.lesson.cards.indexOf(Number(card.dataset.n)) + step];
    if (!next) return false;
    for (const other of this.all) other.tabIndex = -1;
    next.tabIndex = 0;
    next.focus();
    return true;
  }
}
