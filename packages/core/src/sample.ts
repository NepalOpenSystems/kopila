// The earlier, simpler lesson format, kept only for packages/content/samples. New lessons follow FORMAT.md.
import type { Both } from './text.ts';

export type SampleRound = { item: string; n: number; say: Both } & (
  { type: 'count' } | { type: 'howmany'; choices: number[] } | { type: 'give'; tray: number }
);

export type Sample = {
  id: string;
  chapterId: string;
  title: Both;
  goal: Both;
  numbers: number[];
  rounds: SampleRound[];
  end: Both;
};
