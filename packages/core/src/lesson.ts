// The shape of a lesson file. packages/content/FORMAT.md explains every field in words.
import type { Both, Lang, Line, LineRef, Wording } from './text.ts';

/** A face of a card: words, a picture, a character or maths. */
export type CardSource = {
  id?: string;
  text?: Line;
  thing?: string;
  who?: string;
  count?: number;
  math?: string;
  label?: Wording;
  table?: { head: Wording[]; rows: Wording[][] };
  right?: boolean;
  reply?: LineRef;
  bin?: string;
  say?: LineRef;
};

export type PairSource = { id: string; a: CardSource; b: CardSource };

/** One set of numbers for a step that changes from play to play. */
export type Draw = { thing?: string; groups?: number[]; ask?: LineRef };

export type StepType =
  | 'tell'
  | 'example'
  | 'count'
  | 'join'
  | 'takeaway'
  | 'make'
  | 'choose'
  | 'match'
  | 'sort'
  | 'order'
  | 'trace'
  | 'read'
  | 'answer'
  | 'explore'
  | 'do'
  | 'end';

export type StepSource = {
  id: string;
  type: StepType;
  help?: 'show' | 'together' | 'alone';
  check?: boolean;
  tieBreak?: boolean;
  about?: string;
  say?: LineRef[];
  ask?: LineRef;
  hint?: LineRef;
  reply?: LineRef;
  finding?: LineRef;
  more?: LineRef;
  fewer?: LineRef;
  show?: CardSource[];
  thing?: string;
  groups?: number[];
  draws?: Draw[];
  play?: 'watch' | 'send' | 'apart';
  touch?: boolean | string;
  arrive?: boolean;
  firstIn?: boolean;
  from?: number;
  take?: number;
  target?: number;
  options?: CardSource[];
  shuffle?: boolean;
  lines?: CardSource[];
  bins?: CardSource[];
  items?: CardSource[];
  pairs?: PairSource[];
  glyph?: Wording;
  size?: string;
  model?: string;
  settings?: ExploreSettings;
  materials?: Wording[];
  passage?: { title?: Wording; lines: Wording[]; source: string };
  accept?: (number | string)[];
  kind?: 'number' | 'text';
  tolerance?: number;
  unit?: Wording;
  replies?: { when: unknown; reply: LineRef }[];
};

export type ExploreSettings = { thing: string; container: string; start: Place; goal: Place };
export type Place = 'inside' | 'outside';

/** Each segment starts on a lesson step and ends at the next timestamp. */
export type LessonVideo = {
  asset: string;
  segments: { step: string; start: number; captions: (Both & { at: number })[] }[];
};

export type Lesson = {
  video?: LessonVideo;
  format: 1;
  id: string;
  chapterId: string;
  topics?: string[];
  grade: number;
  subject: string;
  title: Both;
  goal: Both;
  minutes: number;
  listStatus: string;
  review: 'draft' | 'checked' | 'approved';
  /** The language being taught, in a language lesson. */
  teaches?: Lang;
  /** Swaps who plays a role, in this lesson only. */
  cast?: Record<string, string>;
  /** "doko" for the basket play. Left out for lessons made of ordinary steps. */
  scene?: 'doko';
  cards?: number[];
  intro?: string[];
  replayFrom?: string;
  lines?: Record<string, Line>;
  /** Pictures this lesson wants and that nobody has drawn yet. */
  things?: Record<string, Both & { describe: string }>;
  models?: Record<string, { describe: string }>;
  steps: StepSource[];
  grownups: { idea: Both; tryIt: Both; honest?: Both[] };
  notes?: string[];
};
