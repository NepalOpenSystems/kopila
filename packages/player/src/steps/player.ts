// Plays lessons made of ordinary steps (tell, choose, sort, trace and so on) in the same courtyard as the doko play.
// The player is one object that holds the parts. Each part is in its own file and reaches the others here.
// How each type of step plays is in kinds/.
import type { Lang, PlayerMessage, PreparedLine, Settings, StepsBoot, StepsLesson } from '@kopila/core';
import { Clock } from '../shared/clock.ts';
import { GrownUpPanel, voiceNotes } from '../shared/grown-up-panel.ts';
import type { Find, Listen } from '../shared/page.ts';
import { Sounds } from '../shared/sounds.ts';
import { Board } from './board.ts';
import { Cue } from './cue.ts';
import { Layout } from './layout.ts';
import { Motion } from './motion.ts';
import { PAGE } from './page.ts';
import { Pictures } from './pictures.ts';
import { Progress } from './progress.ts';
import { Screens } from './screens.ts';
import { Speaker } from './speaker.ts';
import { Ties } from './ties.ts';
import type { TracePad } from './trace-pad.ts';

/** What is going on, which decides what a touch does. */
export type Phase =
  | 'video'
  | 'open'
  | 'say'
  | 'next'
  | 'busy'
  | 'choose'
  | 'touch'
  | 'make'
  | 'match'
  | 'sort'
  | 'order'
  | 'trace'
  | 'explore'
  | 'end';

export type State = {
  lang: Lang;
  /** The number of the step, from 0. */
  step: number;
  phase: Phase;
  /** The child has touched the page, so sound is allowed. */
  isStarted: boolean;
  /** The last line that was said, for "say it again". */
  line: PreparedLine | null;
  /** The child asked to hear it again, so a line that is only for listening is shown as well. */
  showsHidden: boolean;
  /** The last touch came from a keyboard, so the focus is moved along. */
  usesKeyboard: boolean;
};

export type PlayOptions = {
  /** Skips the first screen. Whoever shows the player has a screen of their own. */
  startsNow?: boolean;
  onStep?: (step: number) => void;
};

export class StepsPlayer {
  readonly boot: StepsBoot;
  readonly lesson: StepsLesson;
  readonly settings: Settings;
  readonly options: PlayOptions;
  readonly tellHost: (message: PlayerMessage) => void;
  readonly find: Find;
  readonly app: HTMLElement;
  readonly clock = new Clock();
  readonly sounds = new Sounds();
  readonly state: State = {
    lang: 'en',
    step: 0,
    phase: 'open',
    isStarted: false,
    line: null,
    showsHidden: false,
    usesKeyboard: false,
  };
  private readonly host: HTMLElement;
  private readonly endings: (() => void)[] = [];

  readonly motion: Motion;
  readonly pictures: Pictures;
  readonly speaker: Speaker;
  readonly layout: Layout;
  readonly ties: Ties;
  readonly cue: Cue;
  readonly board: Board;
  readonly progress: Progress;
  readonly screens: Screens;
  readonly panel: GrownUpPanel;
  /** The pad of a `trace` step, while there is one. */
  tracePad: TracePad | null = null;

  constructor(boot: StepsBoot, host: HTMLElement, tellHost: (message: PlayerMessage) => void, options: PlayOptions) {
    this.boot = boot;
    this.lesson = boot.lesson;
    this.settings = boot.settings;
    this.tellHost = tellHost;
    this.options = options;
    this.host = host;
    host.innerHTML = PAGE;
    this.find = id => host.querySelector(`#${id}`) as never;
    this.app = this.find('app');

    this.motion = new Motion(this);
    this.pictures = new Pictures(this);
    this.speaker = new Speaker(this);
    this.layout = new Layout(this);
    this.ties = new Ties(this);
    this.cue = new Cue(this);
    this.board = new Board(this);
    this.progress = new Progress(this);
    this.screens = new Screens(this);
    this.panel = new GrownUpPanel(
      this.find,
      this.listen,
      () => this.panelContent(),
      () => this.speaker.voice.stop(),
    );
  }

  /** Listens until this player is closed. */
  readonly listen: Listen = (target, type, handler) => {
    target.addEventListener(type, handler as EventListener);
    this.whenClosed(() => target.removeEventListener(type, handler as EventListener));
  };

  whenClosed(action: () => void): void {
    this.endings.push(action);
  }

  close(): void {
    this.screens.reset();
    for (const end of this.endings) end();
    this.host.innerHTML = '';
  }

  get texts() {
    return this.lesson.ui[this.state.lang];
  }

  get isGreeting(): boolean {
    return this.app.classList.contains('greet');
  }

  setFace(face: string): void {
    this.app.setAttribute('data-face', face);
  }

  private panelContent() {
    const { lang } = this.state;
    const texts = this.lesson.grown[lang];
    return {
      lang,
      texts,
      closeLabel: this.texts.close,
      voiceNotes: voiceNotes(texts, this.boot.voiceIsAI, this.speaker.voice.canSpeak('ne')),
      ...this.progress.results(),
    };
  }
}
