// The doko play: things go under a basket, and the child works out how many there are.
// The player is one object that holds the parts of the scene. Each part is in its own file and reaches the others here.
import type { DokoBoot, DokoLesson, DokoRound, Lang, Settings, Thing } from '@kopila/core';
import { Clock } from '../shared/clock.ts';
import type { GrownUpPanel } from '../shared/grown-up-panel.ts';
import type { Find } from '../shared/page.ts';
import { Sounds } from '../shared/sounds.ts';
import { Basket } from './basket.ts';
import { Camera } from './camera.ts';
import { Cards } from './cards.ts';
import { Cue } from './cue.ts';
import { Guide } from './guide.ts';
import { Hen } from './hen.ts';
import { LitGround } from './lit-ground.ts';
import { Moves } from './moves.ts';
import { Pointer } from './pointer.ts';
import { Progress } from './progress.ts';
import { Screens } from './screens.ts';
import { Speaker } from './speaker.ts';
import { Things } from './things.ts';
import { TotalCard } from './total-card.ts';
import { TouchTargets } from './touch-targets.ts';
import type { DokoView } from './view.ts';
import { Weather } from './weather.ts';

/** What is going on, which decides what a touch does. */
export type Phase = 'open' | 'watch' | 'gather' | 'touch' | 'guess' | 'lift' | 'reveal' | 'make' | 'end';

export type State = {
  lang: Lang;
  /** The id of the round, or "open" on the first screen. The last picture is the round "end". */
  round: string;
  phase: Phase;
  /** Groups wait on the lower line, because no cards are in the way. */
  isLow: boolean;
  /** Everyone has stepped into the light to be counted. */
  isLit: boolean;
  /** The world holds its breath while the child thinks: no rain, no movement. */
  isHeld: boolean;
  /** The child has touched the page, so sound is allowed. */
  isStarted: boolean;
  /** How many things are walking, or how many times the basket is moving, right now. */
  moving: number;
  /** The last touch came from a keyboard, so the focus should be shown and moved. */
  usesKeyboard: boolean;
  attempt: number;
};

export class DokoPlayer {
  readonly boot: DokoBoot;
  readonly lesson: DokoLesson;
  readonly settings: Settings;
  readonly find: Find = id => document.getElementById(id) as never;
  readonly app = this.find('app');
  readonly clock = new Clock();
  readonly sounds = new Sounds();
  readonly state: State = {
    lang: 'en',
    round: 'open',
    phase: 'open',
    isLow: false,
    isLit: false,
    isHeld: false,
    isStarted: false,
    moving: 0,
    usesKeyboard: false,
    attempt: 1,
  };
  view!: DokoView;

  readonly speaker: Speaker;
  readonly basket: Basket;
  readonly things: Things;
  readonly targets: TouchTargets;
  readonly litGround: LitGround;
  readonly totalCard: TotalCard;
  readonly weather: Weather;
  readonly cards: Cards;
  readonly pointer: Pointer;
  readonly cue: Cue;
  readonly camera: Camera;
  readonly guide: Guide;
  readonly hen: Hen;
  readonly moves: Moves;
  readonly progress: Progress;
  readonly screens: Screens;
  panel!: GrownUpPanel;

  constructor(boot: DokoBoot) {
    this.boot = boot;
    this.lesson = boot.lesson;
    this.settings = boot.settings;
    this.speaker = new Speaker(this);
    this.basket = new Basket(this);
    this.things = new Things(this);
    this.targets = new TouchTargets(this);
    this.litGround = new LitGround(this);
    this.totalCard = new TotalCard(this);
    this.weather = new Weather(this);
    this.cards = new Cards(this);
    this.pointer = new Pointer(this);
    this.cue = new Cue(this);
    this.camera = new Camera(this);
    this.guide = new Guide(this);
    this.hen = new Hen(this);
    this.moves = new Moves(this);
    this.progress = new Progress(this);
    this.screens = new Screens(this);
  }

  get isGreeting(): boolean {
    return this.state.round === 'open';
  }

  get isLastPicture(): boolean {
    return this.state.round === 'end';
  }

  get texts() {
    return this.lesson.ui[this.state.lang];
  }

  kindOf(id: string): Thing {
    return this.lesson.things[id];
  }

  roundCalled(id: string): DokoRound | undefined {
    return this.lesson.rounds.find(round => round.id === id);
  }

  /** Runs something that moves. Nudges wait until nothing moves. */
  async moved<T>(work: () => Promise<T>): Promise<T> {
    const { run } = this.clock;
    this.state.moving++;
    try {
      return await work();
    } finally {
      if (run === this.clock.run) this.state.moving--;
    }
  }

  /** The world goes still, or moves again. */
  hold(isHeld: boolean): void {
    this.state.isHeld = isHeld;
    this.app.classList.toggle('hold', isHeld);
    this.weather.onHold();
  }
}
