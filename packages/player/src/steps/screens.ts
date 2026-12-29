// The first screen, the run of the lesson, and the change of language.
import type { Lang } from '@kopila/core';
import { Gone } from '../shared/clock.ts';
import { touched } from '../shared/page.ts';
import { labelScreen } from '../shared/screen-labels.ts';
import { KINDS } from './kinds/index.ts';
import { Video } from './video.ts';
import { Part } from './part.ts';

export class Screens extends Part {
  private readonly video = new Video(this.player);

  /** Listens to the buttons of the bar, the first screen and the last one. */
  start(): void {
    const { cue, listen, options, progress, sounds, speaker, tellHost } = this.player;
    this.find('open').addEventListener('click', event => {
      const choice = touched(event, '[data-l]');
      if (choice) this.begin(choice.dataset.l as Lang);
    });
    this.find('restart').onclick = () => {
      progress.forgetAnswers();
      this.state.step = 0;
      progress.save();
      this.find('restart').hidden = true;
    };
    this.find('lang').onclick = () => {
      sounds.turnOn();
      this.setLang(this.state.lang === 'en' ? 'ne' : 'en');
    };
    this.find('say').onclick = () => {
      sounds.turnOn();
      this.state.showsHidden = true;
      cue.wait();
      speaker.sayAgain();
    };
    this.find('home').onclick = () => {
      if (options.startsNow || this.state.phase === 'open') tellHost({ type: 'leave' });
      else this.open();
    };
    this.find('again').onclick = () => {
      sounds.turnOn();
      progress.forgetAnswers();
      this.play(0);
    };
    this.find('talk').addEventListener('click', () => {
      if (this.state.phase === 'say') speaker.voice.stop();
    });
    listen(document, 'keydown', () => {
      this.state.usesKeyboard = true;
    });
    listen(document, 'pointerdown', () => {
      this.state.usesKeyboard = false;
    });
    listen(document, 'visibilitychange', () => {
      if (document.hidden) {
        this.video.pause();
        speaker.voice.hush();
      } else speaker.voice.restart();
    });
  }

  /** A clean stage. Everything that is still running ends. */
  reset(): void {
    const { app, board, clock, cue, speaker, ties } = this.player;
    clock.cancel();
    this.video.cancel();
    speaker.voice.stop();
    cue.forgetTurn();
    this.player.tracePad = null;
    this.state.line = null;
    speaker.clearCaption();
    speaker.showMate(null);
    ties.clear();
    board.clear();
    this.find('fx').innerHTML = '';
    this.find('finish').hidden = true;
    app.classList.remove('sunout');
    app.removeAttribute('data-end');
    app.removeAttribute('data-n');
  }

  open(): void {
    const { app, layout, progress } = this.player;
    this.reset();
    this.state.phase = 'open';
    app.classList.add('greet');
    app.setAttribute('data-screen', 'open');
    this.player.setFace('warm');
    this.find('sun').style.opacity = '0';
    this.find('restart').hidden = !progress.resumeAt;
    this.label();
    layout.layOut();
  }

  private begin(lang: Lang): void {
    const { progress, sounds, tellHost } = this.player;
    sounds.turnOn();
    this.state.lang = lang;
    tellHost({ type: 'lang', lang });
    this.label();
    sounds.tap();
    const { resumeAt } = progress;
    if (!resumeAt) progress.forgetAnswers();
    this.play(resumeAt);
  }

  /** Plays from one step to the end of the lesson. */
  async play(from: number): Promise<void> {
    const { app, board, clock, cue, layout, lesson, speaker } = this.player;
    this.reset();
    const { run } = clock;
    app.classList.remove('greet');
    app.setAttribute('data-screen', 'play');
    this.state.isStarted = true;
    layout.layOut();
    try {
      for (let i = from; i < lesson.steps.length; i++) {
        this.enterStep(i);
        const step = lesson.steps[i];
        const watching = this.video.play(step);
        const watched = watching && await watching;
        clock.guard(run);
        // A video can replace a demonstration, never the learner's answer.
        if (!watched || step.type === 'choose') await KINDS[step.type]!(this.player, step);
        clock.guard(run);
        cue.clear();
        if (lesson.steps[i].type === 'end') break;
        this.state.phase = 'busy';
        speaker.clearCaption();
        board.setTray('none');
        await clock.wait(120);
      }
    } catch (error) {
      if (!(error instanceof Gone)) throw error;
    }
  }

  private enterStep(i: number): void {
    const { app, lesson, options, progress, ties } = this.player;
    const { id, type } = lesson.steps[i];
    this.state.step = i;
    ties.clear();
    app.setAttribute('data-step', type);
    app.setAttribute('data-round', id);
    this.player.setFace('warm');
    // The sun comes out a little more with every step.
    this.find('sun').style.opacity = String(Math.min(0.9, i / lesson.steps.length));
    const dotFor = (other: number) => (other < i ? 'was' : other === i ? 'is' : '');
    this.find('dots').innerHTML = lesson.steps.map((_, other) => `<i class="${dotFor(other)}"></i>`).join('');
    if (type !== 'end') progress.save();
    options.onStep?.(i);
  }

  // ---- language: the same place, the same state, other words

  label(): void {
    const { board, boot, find, layout, panel, speaker, texts } = this.player;
    labelScreen(find, this.state.lang, texts, boot.voiceIsAI ? texts.note : texts.tryNote);
    board.relabel();
    this.video.label();
    speaker.relabelMate();
    panel.redraw();
    layout.fit();
    this.player.tracePad?.begin();
  }

  setLang(lang: Lang): void {
    if (lang === this.state.lang) return;
    const { cue, progress, speaker, tellHost } = this.player;
    this.state.lang = lang;
    tellHost({ type: 'lang', lang });
    speaker.stopCaption();
    this.label();
    progress.rememberLang();
    if (this.state.phase === 'open' || this.state.phase === 'video') return;
    speaker.sayAgain();
    cue.wait();
  }
}
