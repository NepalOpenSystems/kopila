// One component for each round type. To add a type: write its component here, add its shape to core's sample.ts,
// and teach packages/tools/src/check-samples.ts its rules.
import type { ComponentType } from 'react';
import { CountRound } from './CountRound';
import { GiveRound } from './GiveRound';
import { HowManyRound } from './HowManyRound';
import type { RoundProps, RoundType } from './round';

// Each component takes only its own type of round, which TypeScript cannot follow through a lookup by type.
export const ROUNDS = { count: CountRound, howmany: HowManyRound, give: GiveRound } as unknown as Record<
  RoundType,
  ComponentType<RoundProps>
>;
