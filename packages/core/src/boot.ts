// The data handed to a lesson player when its page opens: everything it needs, already worked out.
import type { LessonVideo, ExploreSettings, StepType } from './lesson.ts';
import type { Both, Lang, NumberValues } from './text.ts';
import type { ButtonTexts, CharacterArt, GrownUpTexts, Settings, Thing } from './world.ts';

/** What every player receives. `clips` maps a clip's key to its address, or to "wait" if it is still coming. */
export type BootBase = {
  settings: Settings;
  clips: Record<string, string>;
  voiceIsAI: boolean;
  /** The language to begin in. */
  lang?: Lang;
  /** True inside the app, which has a home screen to go back to. */
  hosted?: boolean;
};

export type LessonGrownUpTexts = GrownUpTexts & { idea: string; tryIt: string };

// ---- Lessons made of ordinary steps

export type PreparedLine = Record<Lang, { text: string; lang?: Lang; key?: string }> & {
  by: string;
  face: string | null;
  hidden?: boolean;
  silent?: boolean;
};

export type PreparedCard = {
  id?: string;
  count: number;
  who?: string;
  thing?: string;
  text?: PreparedLine;
  label?: Both;
  /** What is said when the picture is touched. */
  name?: PreparedLine | null;
  right?: boolean;
  reply?: PreparedLine | null;
  bin?: string;
  /** In an example: the number this line shows, in each language. */
  number?: Record<Lang, number | null>;
  say?: PreparedLine | null;
};

export type PreparedPair = { id: string; a: PreparedCard; b: PreparedCard };

export type PreparedStep = {
  id: string;
  type: StepType;
  help?: string;
  check: boolean;
  tieBreak: boolean;
  say: PreparedLine[];
  ask: PreparedLine | null;
  hint: PreparedLine | null;
  reply: PreparedLine | null;
  finding: PreparedLine | null;
  show: PreparedCard[];
  /** The spoken numbers this step may count with. */
  n?: Record<number, PreparedLine | null>;
  options?: PreparedCard[];
  shuffle?: boolean;
  lines?: PreparedCard[];
  bins?: PreparedCard[];
  items?: PreparedCard[];
  pairs?: PreparedPair[];
  glyph?: Both;
  model?: string;
  settings?: ExploreSettings;
  materials?: Both[];
  thing?: string;
  groups?: number[];
  name?: PreparedLine | null;
  done?: PreparedLine | null;
  take?: number;
  left?: number;
  missed?: (PreparedLine | null)[];
  target?: number;
  /** In a `make` step: the reply to each wrong number. */
  wrong?: Record<number, PreparedLine | null>;
};

export type PreparedPicture = Both & {
  /** True when packages/content/things/art.ts draws it. */
  drawn: boolean;
  svg: string | null;
  tight: boolean;
  sound?: string;
  alts?: string[];
  back?: string;
  front?: string;
};

export type PreparedPerson = { id: string; name: Both; drawn: boolean };

export type StepsLesson = {
  video?: LessonVideo & { src: string };
  id: string;
  title: Both;
  teaches: Lang | null;
  steps: PreparedStep[];
  digits: Both;
  ui: Record<Lang, ButtonTexts>;
  grown: Record<Lang, LessonGrownUpTexts>;
};

export type StepsBoot = BootBase & {
  lesson: StepsLesson;
  pics: Record<string, PreparedPicture>;
  people: Record<string, PreparedPerson>;
  /** Width and height of the guide's drawing. */
  guideSize: [number, number];
};

// ---- The doko play

export type DokoLine = Both & { face: string | null; hidden: boolean };

export type DokoMode = 'ready' | 'watch' | 'join' | 'apart' | 'make' | 'end';

export type DokoRound = {
  id: string;
  mode: DokoMode;
  scored: boolean;
  tieBreak?: boolean;
  say: string[];
  ask?: string;
  more?: string;
  fewer?: string;
  thing?: string;
  groups?: number[];
  target?: number;
  touch?: boolean | string;
  arrive?: boolean;
  firstIn?: boolean;
  /** Sets of numbers: each new play of the lesson takes the next one. */
  draws?: { thing?: string; groups?: number[]; ask?: string }[];
};

export type DokoLesson = {
  id: string;
  title: Both;
  cards: number[];
  intro: string[];
  replayFrom: string;
  digits: Both;
  words: Record<Lang, string[]>;
  counted: Record<Lang, string[]>;
  lines: Record<string, DokoLine>;
  rounds: DokoRound[];
  things: Record<string, Thing>;
  end: { thing: string };
  ui: Record<Lang, ButtonTexts>;
  grown: Record<Lang, LessonGrownUpTexts>;
};

export type DokoBoot = BootBase & {
  lesson: DokoLesson;
  guide: { id: string; art: CharacterArt };
  parent: { id: string; art: CharacterArt };
};

export type BootExtras = Partial<Pick<BootBase, 'lang' | 'hosted'>>;
export type { NumberValues };

/** What a player's page tells the app around it. */
export type PlayerMessage = { type: 'open' } | { type: 'leave' } | { type: 'lang'; lang: Lang };

/** Puts a lesson's data into a player's page. "<" is escaped so that no text can end the script early. */
export function fillPage(html: string, boot: BootBase): string {
  const json = JSON.stringify(boot).replace(/</g, '\\u003c');
  return html.replace('"%BOOT%"', () => json);
}
