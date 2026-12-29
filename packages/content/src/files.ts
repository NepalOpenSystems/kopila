// Reads the content from disk, for the tools. The app reads the same files through Metro instead.
import fs from 'node:fs';
import path from 'node:path';
import type { Character, Lesson, Theme, VoiceSettings, World } from '@kopila/core';

/** packages/content */
export const contentFolder = path.join(import.meta.dirname, '..');
/** The top of the repository. */
export const repoFolder = path.join(contentFolder, '../..');

export const inContent = (...parts: string[]) => path.join(contentFolder, ...parts);

export function readJson<T>(file: string): T {
  return JSON.parse(fs.readFileSync(file, 'utf8')) as T;
}

/** Every JSON file in a folder and the folders inside it, in order. */
export function jsonFilesIn(folder: string): string[] {
  if (!fs.existsSync(folder)) return [];
  return fs
    .readdirSync(folder, { withFileTypes: true })
    .flatMap(entry => {
      const file = path.join(folder, entry.name);
      if (entry.isDirectory()) return jsonFilesIn(file);
      return entry.name.endsWith('.json') ? [file] : [];
    })
    .sort();
}

export const lessonFiles = (folder = '') => jsonFilesIn(inContent('lessons', folder));
export const readLesson = (file: string) => readJson<Lesson>(file);

// Standalone lesson and review exports work offline, including short lesson videos.
export function videoSource(lesson: Lesson): string | undefined {
  if (!lesson.video) return;
  const file = inContent('videos', lesson.video.asset + '.mp4');
  return fs.existsSync(file) ? 'data:video/mp4;base64,' + fs.readFileSync(file, 'base64') : undefined;
}

export const loadTheme = () => readJson<Theme>(inContent('config/theme.json'));
export const loadVoiceSettings = () => readJson<VoiceSettings>(inContent('config/voice.json'));

export function loadWorld(): World {
  const cast: World['cast'] = {};
  for (const entry of fs.readdirSync(inContent('cast'), { withFileTypes: true })) {
    if (entry.isDirectory()) cast[entry.name] = readJson<Character>(inContent('cast', entry.name, 'character.json'));
  }
  return {
    roles: readJson<Pick<World, 'roles'>>(inContent('cast/cast.json')).roles,
    cast,
    things: readJson(inContent('things/things.json')),
    standIns: readJson(inContent('things/stand-ins.json')),
    lines: readJson(inContent('shared/lines.json')),
    numbers: readJson(inContent('shared/numbers.json')),
    ui: readJson(inContent('shared/ui.json')),
    settings: readJson(inContent('config/settings.json')),
  };
}
