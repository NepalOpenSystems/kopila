import type { Sample, SampleRound } from '@kopila/core';

export type RoundType = SampleRound['type'];

export type RoundProps<Type extends RoundType = RoundType> = {
  round: Extract<SampleRound, { type: Type }>;
  lesson: Sample;
  /** Changes the question line, and says it aloud. */
  ask: (written: string, spoken?: string) => void;
  /** Changes the question line without speaking. */
  show: (written: string, spoken?: string) => void;
  win: (n: number) => void;
  next: () => void;
};

export const upTo = (n: number) => Array.from({ length: n }, (_, i) => i);
