// How each type of step plays, by the names in packages/content/FORMAT.md. To add one: write its file, add it here, and
// describe it in packages/core/src/step-types.ts.
import type { PreparedStep, StepType } from '@kopila/core';
import type { StepsPlayer } from '../player.ts';
import { choose } from './choose.ts';
import { count } from './count.ts';
import { end } from './end.ts';
import { example } from './example.ts';
import { explore } from './explore.ts';
import { join } from './join.ts';
import { make } from './make.ts';
import { match } from './match.ts';
import { order } from './order.ts';
import { sort } from './sort.ts';
import { takeaway } from './takeaway.ts';
import { doTask, tell } from './tell.ts';
import { trace } from './trace.ts';

/** Plays one step. It ends when the lesson may go on. */
export type PlayStep = (player: StepsPlayer, step: PreparedStep) => Promise<void>;

export const KINDS: Partial<Record<StepType, PlayStep>> = {
  tell,
  do: doTask,
  example,
  choose,
  count,
  takeaway,
  join,
  make,
  match,
  sort,
  order,
  trace,
  explore,
  end,
};
