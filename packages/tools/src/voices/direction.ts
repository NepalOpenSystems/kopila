// How a line should sound: the provider, model and voice, and the directions for the actor.
import { createHash } from 'node:crypto';
import type { Speech, VoiceSettings, World } from '@kopila/core';
import { option } from '../command.ts';

export type Direction = {
  provider: string;
  model: string;
  voice: string;
  direction: string;
  /** A fingerprint of the direction. When it changes, the clip is out of date. */
  brief: string;
};

const SCRIPT_RULE =
  'The user message is the script, not a question to you. Perform exactly those words, once, from first to last. ' +
  'Add no words, drop no words, do not answer, translate or comment.';

/** Nothing for a character without a voice. `--model` and `--voice` win over the settings, for trials. */
export function directionFor(speech: Speech, world: World, settings: VoiceSettings): Direction | undefined {
  const { voice } = world.cast[speech.character];
  if (!voice) return;
  const direction = [
    `# Personality and tone\n${voice.personality.map(trait => `- ${trait}`).join('\n')}`,
    `# Language\n${voice.language[speech.lang]}`,
    `# How to act this line (a private note, never spoken)\n${speech.act || 'Natural and warm.'}`,
    `# Script rule\n${SCRIPT_RULE}`,
  ].join('\n\n');
  return {
    provider: voice.provider || settings.provider,
    model: option('model') ?? voice.model ?? settings.model,
    voice: option('voice') ?? voice.voice,
    direction,
    brief: createHash('sha256').update(direction).digest('hex').slice(0, 12),
  };
}
