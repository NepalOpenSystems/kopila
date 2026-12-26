// What is said and shown: one line at a time, by the guide or by somebody else in a round picture.
import { writeNumber, type PreparedLine } from '@kopila/core';
import { STEPS } from '../config.ts';
import { ICONS } from '../scene/icons.ts';
import { quiet } from '../shared/clock.ts';
import { escapeHtml, px } from '../shared/page.ts';
import { sentences } from '../shared/sentences.ts';
import { Voice, type Words } from '../shared/voice.ts';
import { Part } from './part.ts';

type Said = { line: PreparedLine; isBrief: boolean };

type SayOptions = {
  /** Quick, such as a number while counting. The caption and the faces stay as they are. */
  brief?: boolean;
  /** "Say it again" goes on repeating the line before this one. */
  aside?: boolean;
};

const BRIEF_MS = 460;
/** Shorter texts are shown whole. */
const ONE_CAPTION = 30;
const SMALLEST_CAPTION = 15;

export class Speaker extends Part {
  private speaking: PreparedLine | null = null;
  private captionTimers: number[] = [];

  readonly voice = new Voice<Said>({
    sounds: this.player.sounds,
    clips: this.player.boot.clips,
    isStarted: () => this.state.isStarted,
    speed: () => this.player.clock.speed,
    wordsFor: said => this.wordsFor(said),
    onTalking: isTalking => this.showTalking(isTalking),
    caption: (said, words, ms) => this.showCaption(said, words, ms),
    unheard: ({ line }, text) => {
      if (line.hidden) this.write(text, line[this.state.lang].lang);
    },
  });

  digits(n: number): string {
    return writeNumber(n, this.player.lesson.digits[this.state.lang]);
  }

  private wordsFor({ line, isBrief }: Said): Words {
    const { text, key = '', lang = this.state.lang } = line[this.state.lang];
    return { lang, text, key, ms: isBrief ? BRIEF_MS : undefined };
  }

  private showTalking(isTalking: boolean): void {
    const mate = this.find('mate');
    this.player.app.classList.remove('talk');
    mate.classList.remove('talk');
    if (!isTalking) return;
    const isGuide = !this.speaking || this.speaking.by === 'guide';
    (isGuide ? this.player.app : mate).classList.add('talk');
  }

  /** Says a line. It ends when the line has been said, and is cancelled when the lesson moves on. */
  async say(line: PreparedLine | null | undefined, { brief = false, aside = false }: SayOptions = {}): Promise<void> {
    const { clock } = this.player;
    const { lang } = this.state;
    if (!line || line.silent || !line[lang].text) return;
    const { run } = clock;
    if (!brief && !aside) {
      if (this.state.line !== line) this.state.showsHidden = false;
      this.state.line = line;
    }
    this.voice.stop();
    this.speaking = line;
    if (!brief) this.showSpeaker(line);
    await this.voice.play({ line, isBrief: brief }, line.face);
    clock.guard(run);
    if (brief || this.speaking !== line || (line.hidden && !this.state.showsHidden)) return;
    // The whole of it stays on screen to be read.
    this.stopCaption();
    const { text, lang: textLang } = line[this.state.lang];
    this.write(text, textLang);
  }

  /** Says something that nothing waits for. */
  sayAside(line: PreparedLine | null | undefined, brief: boolean): void {
    if (line) quiet(this.say(line, { aside: true, brief }));
  }

  count(line: PreparedLine | null | undefined): Promise<void> {
    return this.say(line, { brief: true });
  }

  async sayAll(lines: PreparedLine[]): Promise<void> {
    this.state.phase = 'say';
    for (const [i, line] of lines.entries()) {
      await this.say(line);
      await this.player.clock.wait(i < lines.length - 1 ? STEPS.pauseBetweenLines : 120);
    }
  }

  /** The line of this moment from its start, or else the last one. False when there is none. */
  sayAgain(): void {
    if (!this.voice.restart() && this.state.line) quiet(this.say(this.state.line));
  }

  // ---- who is speaking

  private showSpeaker({ by, face }: PreparedLine): void {
    const isGuide = by === 'guide';
    this.showMate(isGuide ? null : by);
    if (!isGuide) this.player.setFace('warm');
    else if (face) this.player.setFace(face);
  }

  /** Whoever is not the guide speaks from a round picture. */
  showMate(role: string | null): void {
    const { app, motion, pictures } = this.player;
    const mate = this.find('mate');
    if (!role) {
      mate.hidden = true;
      app.removeAttribute('data-mate');
      return;
    }
    if (mate.dataset.role === role && !mate.hidden) return;
    mate.dataset.role = role;
    mate.innerHTML = `<span class="disc">${pictures.ofPerson(role)}</span><small></small>`;
    mate.hidden = false;
    this.relabelMate();
    app.setAttribute('data-mate', role);
    const start = { opacity: 0, transform: 'translateX(20px)' };
    motion.animate(mate, [start, { opacity: 1, transform: 'none' }], 260);
  }

  relabelMate(): void {
    const mate = this.find('mate');
    if (!mate.hidden) mate.querySelector('small')!.textContent = this.player.pictures.personName(mate.dataset.role!);
  }

  // ---- the caption

  /** Shows one sentence at a time, each for about as long as it takes to say. */
  private showCaption({ line, isBrief }: Said, { text, lang }: Words, ms: number): void {
    const live = this.find('live');
    live.lang = lang;
    live.textContent = text;
    if (isBrief) return;
    this.stopCaption();
    if (line.hidden && !this.state.showsHidden) {
      const caption = this.find('caption');
      caption.innerHTML = `<span class="ear">${ICONS.again}</span>`;
      caption.style.fontSize = '';
      return;
    }
    let shown = 0;
    for (const part of text.length > ONE_CAPTION ? sentences(text) : [text]) {
      const delay = (ms * shown) / text.length;
      shown += part.length;
      if (delay) this.captionTimers.push(this.player.clock.after(delay, () => this.write(part, lang)));
      else this.write(part, lang);
    }
  }

  /** Writes the caption in the largest letters that fit. */
  private write(text: string, lang = this.state.lang): void {
    const caption = this.find('caption');
    caption.lang = lang;
    caption.innerHTML = `<span>${escapeHtml(text)}</span>`;
    const words = caption.firstElementChild as HTMLElement;
    let size = Math.min(27 * this.player.layout.view.u, 36);
    for (let tries = 0; tries < 14; tries++) {
      caption.style.fontSize = px(size);
      if (words.offsetHeight <= caption.clientHeight && words.offsetWidth <= caption.clientWidth) break;
      size = Math.max(SMALLEST_CAPTION, size * 0.93);
    }
  }

  stopCaption(): void {
    this.captionTimers.forEach(clearTimeout);
    this.captionTimers = [];
  }

  clearCaption(): void {
    this.stopCaption();
    this.find('caption').innerHTML = '';
  }
}
