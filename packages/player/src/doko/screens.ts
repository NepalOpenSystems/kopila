// The first screen, the run of the lesson, and the change of language.
import type { Lang } from '@kopila/core';
import { drawThing } from '../scene/drawings.ts';
import { Gone, ignore, prefersStill, quiet } from '../shared/clock.ts';
import { tellHost } from '../shared/host.ts';
import { element, moveTo, touched } from '../shared/page.ts';
import { labelScreen } from '../shared/screen-labels.ts';
import type { FullRound } from './moves.ts';
import { Part } from './part.ts';
import { ROUNDS } from './rounds/index.ts';

export class Screens extends Part {
  /** The one that peeks out from under the basket on the first screen. */
  private chick: HTMLElement | null = null;

  /** Listens to the buttons of the bar, the first screen and the last one. */
  start(): void {
    const { player } = this;
    const { cue, progress, sounds, speaker } = player;
    const press = (id: string, action: () => void) => {
      this.find(id).onclick = () => {
        sounds.turnOn();
        action();
      };
    };
    press('lang', () => this.setLang(this.state.lang === 'en' ? 'ne' : 'en'));
    press('say', () => {
      const isRestarted = speaker.voice.isBusy;
      cue.wait();
      quiet(Promise.resolve(speaker.sayAgain()));
      if (!isRestarted) cue.show();
    });
    press('home', () => {
      if (this.isOpen) return tellHost({ type: 'leave' });
      this.open();
      this.focusFirstChoice();
    });
    press('again', () => {
      const { answered, right, of } = progress.score(progress.answers);
      const needsPractice = answered === of && right < 2;
      progress.playAgain();
      this.play(needsPractice ? player.lesson.replayFrom : player.lesson.rounds[0].id);
    });
    press('restart', () => {
      progress.forgetAnswers();
      progress.save(player.lesson.rounds[0].id);
      this.find('restart').hidden = true;
      this.focusFirstChoice();
    });
    this.find('open').addEventListener('click', event => {
      const choice = touched(event, '[data-l]');
      if (choice) this.begin(choice.dataset.l as Lang);
    });
    document.addEventListener('visibilitychange', () => this.onVisibility());
  }

  private get isOpen(): boolean {
    return this.player.app.getAttribute('data-screen') === 'open';
  }

  private focusFirstChoice(): void {
    this.player.pointer.focus(this.find('open').querySelector<HTMLElement>('[data-l]')!);
  }

  /** A hidden page is silent. When it comes back, the line that was cut short, or the cue, is said again. */
  private onVisibility(): void {
    const { cue, speaker, weather } = this.player;
    if (document.hidden) {
      weather.hush();
      speaker.voice.hush();
      cue.stop();
      return;
    }
    weather.playSound();
    if (speaker.voice.restart()) return;
    cue.wait();
    cue.repeat();
  }

  /** A clean stage. Everything that is still running ends. */
  private reset(): void {
    const { player } = this;
    const { basket, camera, cards, clock, cue, hen, litGround, pointer, speaker, things, totalCard } = player;
    clock.cancel();
    speaker.voice.stop();
    cue.clear();
    pointer.reset();
    basket.reset();
    camera.staysAside = false;
    litGround.joined = litGround.brightness = 0;
    this.state.moving = 0;
    player.hold(false);
    speaker.clearCaption();
    things.clear();
    this.find('pool').style.opacity = '0';
    this.find('fx').innerHTML = '';
    totalCard.hide();
    hen.remove();
    cards.chosen = null;
    speaker.line = null;
    cards.showTag(null);
    cards.show(false);
    cards.allowLift(false);
    this.find('finish').hidden = true;
    this.chick?.remove();
    this.chick = null;
  }

  // ---- the first screen

  open(): void {
    const { player } = this;
    const { app, basket, camera, hen, lesson, progress, speaker, weather } = player;
    this.reset();
    this.state.round = this.state.phase = 'open';
    app.setAttribute('data-screen', 'open');
    app.removeAttribute('data-round');
    speaker.setFace('warm');
    weather.showFor('open');
    basket.hangs = 'greeting';
    basket.away = 1;

    const { thing } = lesson.end;
    this.chick = element('it', `<div class="sh"></div><div class="art">${drawThing(thing, 1)}</div>`);
    this.chick.dataset.k = player.kindOf(thing).moves;
    this.chick.style.zIndex = '22';
    this.find('items').append(this.chick);
    camera.layOut();
    hen.appear('open');
    this.find('restart').hidden = !progress.resumeAt;
    this.label();
    this.peek(this.chick).catch(ignore);
  }

  placeChick(): void {
    const { greeting, thingSize, u } = this.view;
    if (this.chick) this.chick.style.transform = moveTo(greeting.x + 6 * u, greeting.y - thingSize + 4 * u);
  }

  /** The basket rises and falls beside the guide, and someone is under it. */
  private async peek(chick: HTMLElement): Promise<void> {
    const { basket, clock } = this.player;
    basket.lift = 0.8;
    basket.draw();
    if (prefersStill()) return;
    for (;;) {
      await clock.wait(2600);
      await basket.liftTo(0.35, 700);
      await clock.wait(900);
      await basket.liftTo(0.85, 700);
      chick
        .querySelector('.art')!
        .animate([{ transform: 'none' }, { transform: `translateY(${-10 * this.view.u}px)` }, { transform: 'none' }], {
          duration: 380,
        });
      await clock.wait(2400);
    }
  }

  private begin(lang: Lang): void {
    const { lesson, progress, sounds } = this.player;
    sounds.turnOn();
    this.state.isStarted = true;
    this.state.lang = lang;
    tellHost({ type: 'lang', lang });
    this.label();
    sounds.tap();
    const { resumeAt } = progress;
    if (resumeAt) return void this.play(resumeAt);
    progress.playAgain();
    this.play(lesson.rounds[0].id, true);
  }

  // ---- the run

  /** Plays from one round to the end of the lesson. */
  async play(roundId: string, withIntro = false): Promise<void> {
    const { player } = this;
    const { app, basket, clock, moves, progress, things } = player;
    let needsLayout = player.isGreeting;
    this.reset();
    const { run } = clock;
    let round = progress.withNumbers(player.roundCalled(roundId));
    if (!round) return;
    this.state.isStarted = true;
    app.setAttribute('data-screen', 'play');
    try {
      if (withIntro) {
        await this.introduce(round.id);
        needsLayout = false;
      }
      while (round) {
        clock.guard(run);
        this.enterRound(round.id, round.mode, needsLayout);
        needsLayout = false;
        await ROUNDS[round.mode](player, round as FullRound);
        if (round.mode === 'end') break;

        player.cards.allowLift(false);
        player.speaker.clearCaption();
        const next = progress.withNumbers(progress.nextAfter(round.id));
        // Those in the last round stay for the ending, if they are the ones it wants.
        const [first] = things.items;
        const staysForEnd =
          next?.mode === 'end' && things.items.length === next.groups![0] && first.kind === next.thing;
        round = next;
        if (staysForEnd) {
          await moves.clearStage();
          continue;
        }
        await moves.everyoneOut();
        if (!round?.firstIn) await basket.drop();
      }
    } catch (error) {
      if (!(error instanceof Gone)) throw error;
    }
  }

  private async introduce(firstRound: string): Promise<void> {
    const { basket, camera, clock, guide, hen, lesson, speaker, weather } = this.player;
    const [hello, ...others] = lesson.intro;
    this.state.phase = 'watch';
    this.state.round = 'open';
    basket.hangs = 'greeting';
    basket.away = 1;
    weather.showFor('open');
    camera.layOut();
    hen.appear('open');
    await Promise.all([speaker.say(hello), hen.leave()]);
    await clock.wait(150);
    this.state.round = firstRound;
    this.state.isLow = true;
    speaker.clearCaption();
    weather.showFor(firstRound);
    await guide.walkIn();
    for (const line of others) await speaker.say(line);
  }

  private enterRound(id: string, mode: string, needsLayout: boolean): void {
    const { app, basket, camera, guide, progress, speaker, weather } = this.player;
    this.state.round = id;
    this.state.attempt = 1;
    this.state.isLow = mode !== 'apart';
    speaker.line = null;
    app.setAttribute('data-round', id);
    weather.showFor(id);
    speaker.clearCaption();
    if (needsLayout) camera.layOut();
    else if (mode === 'end') {
      speaker.placeCaption();
      guide.walkToEnd();
    } else {
      guide.place();
      speaker.placeCaption();
      basket.draw();
      camera.aim();
    }
    if (mode !== 'end') progress.save();
  }

  // ---- language: the same place, the same state, other words

  label(): void {
    const { cards, lesson, panel, targets, texts, things, totalCard } = this.player;
    const { lang } = this.state;
    const other = lang === 'en' ? 'ne' : 'en';
    document.title = `${lesson.title[lang]} · ${lesson.title[other]}`;
    labelScreen(this.player.find, lang, texts, texts.note);
    cards.relabel();
    things.relabel();
    targets.relabel();
    totalCard.relabel();
    panel.redraw();
  }

  setLang(lang: Lang): void {
    if (lang === this.state.lang) return;
    const { cue, progress, speaker } = this.player;
    this.state.lang = lang;
    tellHost({ type: 'lang', lang });
    this.label();
    progress.rememberLang();
    if (this.isOpen) return;
    quiet(speaker.switchLanguage());
    cue.wait();
  }
}
