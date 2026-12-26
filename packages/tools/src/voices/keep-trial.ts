import { copyFileSync, existsSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { readBooks, TRIALS, VOICES, writeBook } from '../clip-books.ts';

/** Puts a trial's clips in place of the ones in use. Returns how many, or nothing when there is no such trial. */
export function keepTrial(name: string): number | undefined {
  const trial = join(TRIALS, name);
  if (!name || !existsSync(trial)) return;
  const inUse = readBooks();
  let kept = 0;
  for (const [key, book] of Object.entries(readBooks(trial))) {
    mkdirSync(join(VOICES, key), { recursive: true });
    for (const clip of Object.keys(book)) {
      copyFileSync(join(trial, key, `${clip}.mp3`), join(VOICES, key, `${clip}.mp3`));
      kept++;
    }
    writeBook(key, { ...inUse[key], ...book });
  }
  return kept;
}
