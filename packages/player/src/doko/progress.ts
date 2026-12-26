// Which round comes next, how the child is doing, and what is remembered on this device.
import type { DokoRound, Lang } from '@kopila/core';
import { Memory, type Answers } from '../shared/memory.ts';
import { Part } from './part.ts';

type Saved = {
  round: string;
  answers: Answers;
  first: Answers;
  firstDone: boolean;
  plays: number;
  set: number;
  done: boolean;
  lang: Lang;
  at: number;
};

export type Score = {
  right: number;
  answered: number;
  of: number;
  /** The answer to the tie-break, if it was asked. */
  tieBreak?: boolean;
};

export class Progress extends Part {
  private readonly memory = new Memory<Saved>(this.player.lesson.id);
  answers: Answers = {};
  /** The answers of the first play. Anything later may be memory. */
  first: Answers = {};
  isDone = false;
  plays = 0;
  /** Which set of numbers this play uses. Each new play takes the next. */
  set = 0;
  private isFirstDone = false;

  restore(): void {
    const { saved } = this.memory;
    if (!saved) {
      this.state.lang = this.player.boot.lang ?? 'en';
      return;
    }
    this.answers = saved.answers || {};
    this.first = saved.first || {};
    this.isFirstDone = Boolean(saved.firstDone);
    this.plays = Number(saved.plays) || 0;
    this.set = Number(saved.set) || 0;
    this.isDone = Boolean(saved.done);
    this.state.lang = saved.lang === 'ne' ? 'ne' : 'en';
  }

  save(round = this.state.round): void {
    this.memory.save({
      round,
      answers: this.answers,
      first: this.first,
      firstDone: this.isFirstDone,
      plays: this.plays,
      set: this.set,
      done: this.isDone,
      lang: this.state.lang,
      at: Date.now(),
    });
  }

  rememberLang(): void {
    this.memory.update({ lang: this.state.lang });
  }

  /** The round to go on from, if the child was here not long ago. */
  get resumeAt(): string | null {
    const { saved } = this.memory;
    const { rounds } = this.player.lesson;
    if (!saved || saved.done || saved.round === rounds[0].id) return null;
    if (!this.memory.isRecent(this.player.settings.resumeWithinMinutes)) return null;
    return rounds.some(round => round.id === saved.round) ? saved.round : null;
  }

  /** A new play draws new numbers. */
  playAgain(): void {
    if (this.isDone) this.set++;
    this.forgetAnswers();
  }

  forgetAnswers(): void {
    this.answers = {};
    this.isDone = false;
  }

  record(roundId: string, guess: number, answer: number): void {
    if (this.answers[roundId]) return;
    this.answers[roundId] = { guess, ok: guess === answer };
    if (!this.plays && !this.first[roundId]) this.first[roundId] = this.answers[roundId];
    this.save();
  }

  finish(): void {
    this.isDone = true;
    if (!this.plays) this.isFirstDone = true;
    this.plays++;
    this.save();
  }

  score(answers: Answers): Score {
    const { rounds } = this.player.lesson;
    const scored = rounds.filter(round => round.scored && !round.tieBreak);
    const given = scored.map(round => answers[round.id]).filter(Boolean);
    const tieBreak = rounds.find(round => round.tieBreak && answers[round.id]);
    return {
      right: given.filter(answer => answer.ok).length,
      answered: given.length,
      of: scored.length,
      tieBreak: tieBreak && answers[tieBreak.id].ok,
    };
  }

  /** The tie-break is only played after exactly one miss. In the first play, its first answers decide. */
  nextAfter(roundId: string): DokoRound | undefined {
    const { rounds } = this.player.lesson;
    const index = rounds.findIndex(round => round.id === roundId) + 1;
    const { right, answered, of } = this.score(this.plays ? this.answers : this.first);
    const missedOne = answered === of && right === of - 1;
    return rounds[index]?.tieBreak && !missedOne ? rounds[index + 1] : rounds[index];
  }

  /** The round with this play's set of numbers. */
  withNumbers(round: DokoRound | undefined): DokoRound | undefined {
    if (!round?.draws) return round;
    return { ...round, ...round.draws[this.set % round.draws.length] };
  }

  /** What the grown-up reads about how it went. */
  results(): { result: string; repeat: string } {
    const { lesson, speaker } = this.player;
    const texts = lesson.grown[this.state.lang];
    const fill = (text: string, { right, of, tieBreak }: Score) =>
      text
        .replace('{r}', speaker.digits(right + (tieBreak ? 1 : 0)))
        .replace('{q}', speaker.digits(of + (tieBreak === undefined ? 0 : 1)));

    const first = this.score(this.first);
    const missedOne = first.right === first.of - 1;
    const isReady = first.right === first.of || (missedOne && first.tieBreak);
    const verdict = isReady ? texts.ready : missedOne ? texts.almost : texts.again;
    const later = this.isRepeat ? this.score(this.answers) : null;
    return {
      result: first.answered < first.of ? texts.none : fill(verdict, first),
      repeat: later && later.answered === later.of ? fill(texts.repeat, later) : '',
    };
  }

  private get isRepeat(): boolean {
    const isDifferent = ({ id }: DokoRound) => {
      const answer = this.answers[id];
      return Boolean(answer) && answer.guess !== this.first[id]?.guess;
    };
    return this.plays > 1 || this.player.lesson.rounds.some(isDifferent);
  }
}
