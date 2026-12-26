// Which recorded clip may be played for a line.
import type { Speech } from './speech.ts';

/** What clips.json remembers about how one clip was made. */
export type ClipRecord = {
  text: string;
  act: string;
  provider: string;
  model: string;
  voice: string;
  /** A fingerprint of the personality, language and acting notes that were used. */
  brief: string;
  recorded: string;
};

/** One folder's clips.json, by clip name. */
export type ClipBook = Record<string, ClipRecord>;

/** Every folder's clips.json, by "<character>/<home>". */
export type ClipBooks = Record<string, ClipBook>;

const plain = (text: string) => text.normalize('NFC').trim();

/** The record of a line's clip. A clip whose words no longer match the lesson is never played. */
export function findClip(speech: Speech, books: ClipBooks): ClipRecord | undefined {
  const clip = books[`${speech.character}/${speech.home}`]?.[speech.name];
  return clip && plain(clip.text) === plain(speech.text) ? clip : undefined;
}
