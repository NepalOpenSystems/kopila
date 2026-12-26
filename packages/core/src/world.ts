// The shared content that every lesson draws on: who is who, the things, the common lines and the settings.
import type { Both, Lang, Line } from './text.ts';

export type CharacterArt = {
  /** art.ts, a drawing with parts that the player moves, or an .svg that stays still. A guide needs art.ts. */
  file: string;
  /** Width and height of the drawing. */
  size: [number, number];
  /** The square around the face, for the round picture beside a caption: left, top and side. */
  face?: [number, number, number];
  /** Where the arm that pulls the rope joins the body. Only a guide needs this and the next two. */
  shoulder?: [number, number];
  armLength?: number;
  ropeSide?: number;
  /** More still pictures of the character, by name: { "a-match": "a-match.svg" }. */
  stills?: Record<string, string>;
};

export type CharacterVoice = {
  voice: string;
  personality: string[];
  language: Both;
  provider?: string;
  model?: string;
};

export type Character = {
  id: string;
  status: string;
  name: Both;
  /** The names that are also everyday words, such as तारा (star). Lessons may use those words. */
  alsoWords?: string[];
  about: string;
  /** What they are known for, in a few words. */
  title?: string;
  /** The kind of learning they are good company for. */
  skill?: string;
  /** The first and last grade they suit. */
  grades?: [number, number];
  colour?: string;
  catchphrase?: Both;
  art: CharacterArt | null;
  voice: CharacterVoice | null;
};

/** A thing with a real drawing in packages/content/things/art.ts. */
export type Thing = Both & { sound: string; moves: string; tall?: boolean };

export type StandIns = {
  /** Things that stand edge to edge, with no gap. */
  tight: string[];
  /** SVG by id. "box~front" and "box~back" are halves; "passenger~0" and so on are variations. */
  pictures: Record<string, string>;
};

export type NumberWords = Record<'words' | 'counted', Record<Lang, string[]>> & { digits: Both };

export type ButtonTexts = Record<string, string>;

export type GrownUpTexts = {
  head: string;
  none: string;
  noneYet: string;
  ready: string;
  almost: string;
  again: string;
  goAgain: string;
  repeat: string;
  tryHead: string;
  honestHead: string;
  honest: string[];
  noNe: string;
  device: string;
  ai: string;
  pictures: string;
};

export type Settings = {
  nudgeAfterSeconds: number;
  missesBeforeWeShow: number;
  makeMissesBeforeWeShow: number;
  resumeWithinMinutes: number;
  featuredLesson: string;
};

export type VoiceSettings = {
  provider: string;
  model: string;
  checker: string;
  loudness: number;
  bitrate: string;
  speakUpToGrade: number;
};

export type Theme = Record<
  'ink' | 'ground' | 'mist' | 'glow' | 'chick' | 'bamboo' | 'interior' | 'action' | 'white' | 'bar',
  string
>;

export type World = {
  /** Which character plays each role. */
  roles: Record<string, string>;
  cast: Record<string, Character>;
  things: Record<string, Thing>;
  standIns: StandIns;
  lines: Record<string, Line>;
  numbers: NumberWords;
  ui: { buttons: Record<Lang, ButtonTexts>; grownups: Record<Lang, GrownUpTexts> };
  settings: Settings;
};

/** What a drawing gets to work with. */
export type DrawingKit = {
  theme: Theme;
  /** Rounds a number to one decimal place, to keep the SVG short. */
  round: (n: number) => number;
  /** Wraps SVG shapes in an <svg> of this width and height. */
  svg: (width: number, height: number, inner: string, className?: string) => string;
};

/** packages/content/cast/<id>/art.ts */
export type CharacterDrawing = (kit: DrawingKit) => string;

/** packages/content/things/art.ts. The number varies small details from one copy to the next. */
export type ThingDrawings = (kit: DrawingKit) => Record<string, (variation: number) => string>;
