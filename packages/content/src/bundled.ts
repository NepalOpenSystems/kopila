// Everything in this package, packed into an Expo app. A new lesson, character or recording is found by itself.
// Tools that run in Node use files.ts instead.
/// <reference types="expo/types/metro-require" />
import type { Character, ClipBook, Course, Lesson, Sample, Theme, World } from '@kopila/core';
import cast from '../cast/cast.json';
import settings from '../config/settings.json';
import themeFile from '../config/theme.json';
import lines from '../shared/lines.json';
import numbers from '../shared/numbers.json';
import ui from '../shared/ui.json';
import standIns from '../things/stand-ins.json';
import things from '../things/things.json';

export { default as appConfig } from '../config/app.json';
export { default as appWords } from '../shared/app-words.json';

/** Files by their path inside the folder, without the ending. */
function filesIn<T>(folder: __MetroModuleApi.RequireContext, ending: string): Map<string, T> {
  return new Map(folder.keys().map(path => [path.slice('./'.length, -ending.length), folder(path) as T]));
}

export const courses = [...filesIn<Course>(require.context('../curriculum', true, /\.json$/), '.json').values()];
export const lessons = filesIn<Lesson>(require.context('../lessons', true, /grade-.*\.json$/), '.json');
export const videos = filesIn<number>(require.context('../videos', false, /\.mp4$/), '.mp4');
export const samples = filesIn<Sample>(require.context('../samples', true, /\.json$/), '.json');

/** What each recording says, by "<character>/<home>". */
export const clipBooks = Object.fromEntries(
  filesIn<ClipBook>(require.context('../voices', true, /clips\.json$/), '/clips.json'),
);
/** The packed recordings, by "<character>/<home>/<name>". */
export const recordings = filesIn<number>(require.context('../voices', true, /\.mp3$/), '.mp3');

const characters = filesIn<Character>(require.context('../cast', true, /character\.json$/), '.json');

export const theme: Theme = themeFile;
export const world = {
  roles: cast.roles,
  cast: Object.fromEntries([...characters.values()].map(character => [character.id, character])),
  things,
  standIns,
  lines,
  numbers,
  ui,
  settings,
} as World;
