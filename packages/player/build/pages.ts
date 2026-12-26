// Puts each player into one page that needs nothing else: its HTML, styles, script, characters and theme.
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { drawnCharacters, inContent, loadTheme, loadWorld } from '@kopila/content/files';
import type { DrawingKit } from '@kopila/core';
import { drawingKit } from '../src/scene/svg.ts';
import { bundle } from './bundle.ts';

export { bundle };
const PLAYER = join(import.meta.dirname, '..');
const read = (...path: string[]) => readFileSync(join(PLAYER, ...path), 'utf8');
export const inPlayer = (...path: string[]) => join(PLAYER, ...path);

/** Every player, by the kind of lesson it plays. */
const PLAYERS = {
  doko: { page: 'doko.html', script: 'src/doko/main.ts', styles: ['style.css'] },
  steps: { page: 'steps.html', script: 'src/steps/main.ts', styles: ['style.css', 'steps.css'] },
};
export type PlayerName = keyof typeof PLAYERS;

/** The fonts, the theme's colours, a player's own styles, and the styles that move the characters. */
export function stylesOf(name: PlayerName): string {
  const colours = Object.entries(loadTheme()).map(([colour, value]) => `--${colour}:${value}`);
  const characters = drawnCharacters()
    .map(({ id }) => inContent('cast', id, 'art.css'))
    .filter(existsSync)
    .map(file => readFileSync(file, 'utf8'));
  return [
    read('styles', 'fonts.css'),
    `:root{${colours.join(';')}}`,
    ...PLAYERS[name].styles.map(file => read('styles', file)),
    ...characters,
  ].join('\n');
}

/** The page of a player. `fillPage` in @kopila/core puts a lesson into it. */
export async function playerPage(name: PlayerName): Promise<string> {
  const { page, script } = PLAYERS[name];
  const code = await bundle(inPlayer(script));
  // Functions as replacements, so that "$" in the code is left alone.
  return read('pages', page)
    .replace('%BAR%', () => loadTheme().bar)
    .replace('%CSS%', () => stylesOf(name))
    .replace('%JS%', () => code);
}

/** Faces that the style sheet hides until the character needs them. */
const HIDDEN_FACES = 'jHappy|m-open|m-oh|m-shy';

/** The guide standing still, for the app's own screens. Only the calm face is kept, because the app has no style sheet. */
export async function guidePicture(): Promise<{ size: [number, number]; xml: string }> {
  const { roles, cast } = loadWorld();
  const { id, art } = cast[roles.guide];
  if (!art?.file.endsWith('.ts')) throw new Error(`The guide "${id}" needs a drawing that can move, art.ts`);
  const drawing = (await import(inContent('cast', id, art.file))) as { default: (kit: DrawingKit) => string };
  const xml = drawing
    .default(drawingKit)
    .replace(new RegExp(`<g class="(${HIDDEN_FACES})"[^>]*>.*?</g>`, 'g'), '')
    .replace(new RegExp(`<(path|ellipse) class="(${HIDDEN_FACES})"[^>]*/>`, 'g'), '')
    .replace(/ (class|aria-hidden|focusable)="[^"]*"/g, '');
  return { size: art.size, xml };
}
