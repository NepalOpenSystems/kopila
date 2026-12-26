// The answers, and what is remembered on this device.
import type { Lang, PreparedStep } from '@kopila/core';
import { Memory, type Answers } from '../shared/memory.ts';
import { Part } from './part.ts';

type Saved = {
  i: number;
  answers: Answers;
  first: Answers;
  plays: number;
  done: boolean;
  lang: Lang;
  at: number;
};

export type Score = { right: number; answered: number; of: number };

export class Progress extends Part {
  private readonly memory = new Memory<Saved>(this.player.lesson.id);
  answers: Answers = {};
  /** The answers of the first play. Anything later may be memory. */
  first: Answers = {};
  plays = 0;
  isDone = false;

  restore(): void {
    const { saved } = this.memory;
    if (saved) {
      this.answers = saved.answers || {};
      this.first = saved.first || {};
      this.plays = Number(saved.plays) || 0;
      this.isDone = Boolean(saved.done);
      this.state.lang = saved.lang === 'ne' ? 'ne' : 'en';
    }
    const { lang } = this.player.boot;
    if (lang && (!saved || this.player.options.startsNow)) this.state.lang = lang;
  }

  save(): void {
    this.memory.save({
      i: this.state.step,
      answers: this.answers,
      first: this.first,
      plays: this.plays,
      done: this.isDone,
      lang: this.state.lang,
      at: Date.now(),
    });
  }

  rememberLang(): void {
    this.memory.update({ lang: this.state.lang });
  }

  /** The step to go on from, if the child was here not long ago, or 0. */
  get resumeAt(): number {
    const { saved } = this.memory;
    if (!saved || saved.done || !this.memory.isRecent(this.player.settings.resumeWithinMinutes)) return 0;
    return saved.i > 0 && saved.i < this.player.lesson.steps.length ? saved.i : 0;
  }

  forgetAnswers(): void {
    this.answers = {};
    this.isDone = false;
  }

  finish(): void {
    this.isDone = true;
    this.plays++;
    this.save();
  }

  /** Only the first answer to a step counts. */
  record({ id }: PreparedStep, isRight: boolean, guess: string | number | undefined): void {
    if (this.answers[id]) return;
    this.answers[id] = { ok: isRight, guess };
    if (!this.plays) this.first[id] = this.answers[id];
    this.save();
  }

  score(answers: Answers): Score {
    const checks = this.player.lesson.steps.filter(step => step.check);
    const given = checks.map(step => answers[step.id]).filter(Boolean);
    return { of: checks.length, answered: given.length, right: given.filter(answer => answer.ok).length };
  }

  /** What the grown-up reads about how it went. */
  results(): { result: string; repeat: string } {
    const { lesson, speaker } = this.player;
    const texts = lesson.grown[this.state.lang];
    const fill = (text: string, { right, of }: Score) =>
      text.replace('{r}', speaker.digits(right)).replace('{q}', speaker.digits(of));

    const first = this.score(this.first);
    if (!first.of) return { result: '', repeat: '' };
    let verdict = texts.goAgain;
    if (first.answered < first.of) verdict = texts.noneYet;
    else if (first.right === first.of) verdict = texts.ready;
    else if (first.right === first.of - 1) verdict = texts.almost;

    const later = this.score(this.answers);
    const isRepeated = this.plays > 1 && later.answered === later.of;
    return { result: fill(verdict, first), repeat: isRepeated ? fill(texts.repeat, later) : '' };
  }
}
