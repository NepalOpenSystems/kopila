// The recorded voice clips packed into the app. A new recording is found by itself.
import { recorded } from '../../core/clips';
import type { Speech } from '../../core/speech';

const bookFiles = require.context('../../content/voices', true, /clips\.json$/);
const mp3Files = require.context('../../content/voices', true, /\.mp3$/);
const books = Object.fromEntries(bookFiles.keys().map((k: string) => [k.slice(2, -'/clips.json'.length), bookFiles(k)]));
const mp3s = new Set<string>(mp3Files.keys());

/** The packed file for a line, or undefined when it has no recording with exactly these words. */
export function clipFile(s: Speech): number | undefined {
  const k = `./${s.character}/${s.home}/${s.name}.mp3`;
  return recorded(s, books) && mp3s.has(k) ? (mp3Files(k) as number) : undefined;
}
