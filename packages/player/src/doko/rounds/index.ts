// Every kind of round, by the name that core/doko-lesson.ts gives it.
import type { DokoMode } from '@kopila/core';
import { end } from './end.ts';
import type { PlayRound } from './guess.ts';
import { make } from './make.ts';
import { apart, join, ready, watch } from './simple.ts';

export const ROUNDS: Record<DokoMode, PlayRound> = { ready, watch, join, apart, make, end };
