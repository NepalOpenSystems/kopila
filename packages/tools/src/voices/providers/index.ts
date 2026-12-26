// Services that can speak and listen. To add one: write its file with the same two functions, add it here, and name it
// as "provider" in packages/content/config/voice.json, or in one character's voice.
import type { Lang } from '@kopila/core';
import { openai } from './openai.ts';

export type Take = {
  wav: Buffer;
  /** The words the model says it spoke. */
  said: string;
};

export type Provider = {
  /** The name of the environment variable that holds the key. */
  needs: string;
  /** Acts one line. */
  speak(script: { model: string; voice: string; direction: string; text: string }): Promise<Take>;
  /** Writes down what a listener hears, or nothing when that fails. */
  hear(recording: { model: string; lang: Lang; wav: Buffer }): Promise<string | undefined>;
};

/** The key was refused, so there is no point in going on. */
export class KeyRefused extends Error {}

export const PROVIDERS: Record<string, Provider> = { openai };
