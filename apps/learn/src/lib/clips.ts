import { clipBooks, recordings } from '@kopila/content/bundled';
import { findClip, type Speech } from '@kopila/core';

/** The packed recording of a line, or undefined when there is none with exactly these words. */
export function clipFile(speech: Speech): number | undefined {
  return findClip(speech, clipBooks) && recordings.get(`${speech.character}/${speech.home}/${speech.name}`);
}
