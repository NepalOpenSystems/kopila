// Reads and writes clips.json in packages/content/voices/<character>/<lesson id or "shared">: how each clip was made.
import { existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { inContent, readJson, repoFolder } from '@kopila/content/files';
import type { ClipBook, ClipBooks } from '@kopila/core';

/** The clips in use, and the folder where trials of other voices wait. */
export const VOICES = inContent('voices');
export const TRIALS = join(repoFolder, 'voice-trials');

const foldersIn = (folder: string) =>
  existsSync(folder)
    ? readdirSync(folder, { withFileTypes: true })
        .filter(entry => entry.isDirectory())
        .map(entry => entry.name)
    : [];

/** Every clips.json, by "<character>/<lesson id>". */
export function readBooks(folder = VOICES): ClipBooks {
  const books: ClipBooks = {};
  for (const character of foldersIn(folder)) {
    for (const home of foldersIn(join(folder, character))) {
      const file = join(folder, character, home, 'clips.json');
      if (existsSync(file)) books[`${character}/${home}`] = readJson(file);
    }
  }
  return books;
}

export function writeBook(key: string, book: ClipBook, folder = VOICES): void {
  const sorted = Object.fromEntries(Object.entries(book).sort(([a], [b]) => (a < b ? -1 : 1)));
  mkdirSync(join(folder, key), { recursive: true });
  writeFileSync(join(folder, key, 'clips.json'), JSON.stringify(sorted, null, 1) + '\n');
}
