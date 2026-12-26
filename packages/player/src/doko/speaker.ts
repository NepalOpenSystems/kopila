// What is said and shown: the words of each line, the clip that goes with them, and the caption.
import { clipKey, fillNumbers, writeNumber, type Lang, type NumberValues } from '@kopila/core';
import { px } from '../shared/page.ts';
import { sentences } from '../shared/sentences.ts';
import { Voice, type Words } from '../shared/voice.ts';
import { Part } from './part.ts';

export type Said = { id: string; values: NumberValues };

/** The line that says a number. It is quick, and it leaves the caption alone. */
const COUNTING = 'n';
const COUNTING_MS = 420;
const SMALLEST_CAPTION = 17;

export class Speaker extends Part {
  /** The sentence on screen. */
  caption = '';
  /** The last line that was more than a number, for "say it again". */
  line: Said | null = null;
  /** The child asked to hear it again, so a line that is only for listening is shown as well. */
  private showsHidden = false;
  private captionTimers: number[] = [];

  readonly voice = new Voice<Said>({
    sounds: this.player.sounds,
    clips: this.player.boot.clips,
    isStarted: () => this.state.isStarted,
    speed: () => this.player.clock.speed,
    wordsFor: said => this.wordsFor(said),
    onTalking: isTalking => this.player.app.classList.toggle('talk', isTalking),
    caption: (said, words, ms) => this.showCaption(said, words.text, ms),
  });

  /** A number in the digits of the language. */
  digits(n: number): string {
    return writeNumber(n, this.player.lesson.digits[this.state.lang]);
  }

  numberWord(n: number): string {
    return this.player.lesson.words[this.state.lang][n];
  }

  textOf({ id, values }: Said, lang: Lang = this.state.lang): string {
    const { lines, words, counted } = this.player.lesson;
    return fillNumbers(lines[id][lang], values, { plain: words[lang], counted: counted[lang] });
  }

  private wordsFor(said: Said): Words {
    const { lang } = this.state;
    return {
      lang,
      text: this.textOf(said),
      key: clipKey(said.id, this.player.lesson.lines[said.id], said.values, lang),
      ms: said.id === COUNTING ? COUNTING_MS : undefined,
    };
  }

  /** Says a line. It ends when the line has been said, and is cancelled when the lesson moves on. */
  async say(id: string, values: NumberValues = {}): Promise<void> {
    const { clock } = this.player;
    const { run } = clock;
    const { face } = this.player.lesson.lines[id];
    if (id !== COUNTING) {
      if (this.line && this.line.id !== id) this.showsHidden = false;
      this.line = { id, values };
      this.setFace(face);
    }
    await this.voice.play({ id, values }, face);
    clock.guard(run);
  }

  count = (n: number) => this.say(COUNTING, { n });

  /** The round button in the bar. */
  sayAgain(): void {
    this.showsHidden = true;
    if (!this.voice.restart()) this.repeatLine();
  }

  repeatLine(): Promise<void> {
    return this.line ? this.say(this.line.id, this.line.values) : Promise.resolve();
  }

  /** After a change of language: the line starts again in the new one. */
  switchLanguage(): Promise<void> {
    this.stopCaptionTimers();
    if (!this.voice.restart()) return this.repeatLine();
    if (this.voice.saying?.id === COUNTING && this.line && this.caption) {
      this.show(sentences(this.textOf(this.line)).pop()!);
    }
    return Promise.resolve();
  }

  setFace(face: string | null): void {
    if (face) this.player.app.setAttribute('data-face', face);
  }

  /** One sentence at a time, resting on the last. */
  private showCaption({ id }: Said, text: string, ms: number): void {
    const live = this.find('live');
    live.lang = this.state.lang;
    live.textContent = text;
    if (id === COUNTING) return;

    this.stopCaptionTimers();
    if (this.player.lesson.lines[id].hidden && !this.showsHidden) {
      this.caption = this.find('caption').textContent = '';
      return;
    }
    const parts = id === 'right' ? [text] : sentences(text);
    let shown = 0;
    for (const part of parts) {
      const delay = (ms * shown) / text.length;
      shown += part.length;
      if (delay) this.captionTimers.push(this.player.clock.after(delay, () => this.show(part)));
      else this.show(part);
    }
  }

  /** Shows a sentence on one line if it can be large enough, or else on two. */
  private show(sentence: string): void {
    this.caption = sentence;
    const node = this.find('caption');
    node.lang = this.state.lang;
    node.textContent = sentence;
    const largest = Math.min(28 * this.view.u, 38);
    node.style.whiteSpace = 'nowrap';
    node.style.fontSize = px(largest);

    const range = document.createRange();
    range.selectNodeContents(node);
    const needed = range.getBoundingClientRect().width;
    const available = node.clientWidth;
    const fits = needed <= available * 0.96;
    const size = fits ? largest : Math.max(SMALLEST_CAPTION, ((largest * available) / needed) * 0.96);
    node.style.fontSize = px(size);
    if (size === SMALLEST_CAPTION) node.style.whiteSpace = 'normal';
  }

  refit(): void {
    if (this.caption) this.show(this.caption);
  }

  clearCaption(): void {
    this.stopCaptionTimers();
    this.caption = this.find('caption').textContent = '';
  }

  private stopCaptionTimers(): void {
    this.captionTimers.forEach(clearTimeout);
    this.captionTimers = [];
  }

  /** The caption sits just above whatever the hand uses next. */
  placeCaption(): void {
    const { view, state } = this;
    const { u, h, w } = view;
    const { style } = this.find('caption');
    const place = (left: number, width: number, top: number) => {
      style.left = px(left);
      style.width = px(width);
      style.top = px(top);
    };
    style.height = px(view.captionH);
    if (this.player.isGreeting) place(16, w - 32, h - view.wallH * 0.5 - view.captionH * 0.5);
    else if (view.wide) {
      const low = h - view.captionH - 8 * u;
      const top = this.player.isLastPicture ? Math.min(low, view.end.hen + 56 * u) : low;
      place(view.middle - view.sceneW / 2 + 16, view.sceneW - 32, top);
    } else {
      let top = h - 104 * u;
      if (this.player.cards.areShown) top = h - 212 * u;
      else if (this.player.isLastPicture) top = view.end.hen + 52 * u;
      else if (state.isLit) top = view.litY + 118 * u;
      place(12, w - 24, top);
    }
  }
}
