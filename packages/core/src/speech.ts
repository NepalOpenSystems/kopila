// What is said in a lesson: who says it, the exact words, and which recorded clip holds it.
// The app, the players, the checker and the voice recorder all use this, so they always agree.
import type { Lesson, StepSource } from './lesson.ts';
import { prepareStepsLesson } from './steps-lesson.ts';
import {
  clipKey,
  fillNumbers,
  isLine,
  LANGS,
  numbersNeeded,
  wordingIn,
  type Lang,
  type Line,
  type NumberValues,
} from './text.ts';
import type { Character, World } from './world.ts';

/** One spoken line. Its clip is packages/content/voices/<character>/<home>/<name>.mp3 */
export type Speech = {
  id: string;
  lang: Lang;
  character: string;
  /** The lesson that owns the line, or "shared". */
  home: string;
  key: string;
  name: string;
  act: string;
  face: string | null;
  text: string;
};

/** The largest number under the doko, when a lesson does not list its number cards. */
const DEFAULT_TOP_CARD = 6;

/** Fields of a step that hold words nobody says. */
const UNSPOKEN_FIELDS = ['show', 'describe', 'label', 'accept'];

/** The character that plays a role. A lesson may swap a role with its own `cast`. */
export function characterFor(role: string, lesson: Lesson, world: World): Character {
  return world.cast[lesson.cast?.[role] ?? world.roles[role]];
}

/** Fills {guide} and other roles with names, and {a}, {A}, {ac} and so on with number words. */
export function fillText(text: string, values: NumberValues, lang: Lang, lesson: Lesson, world: World): string {
  const words = { plain: world.numbers.words[lang], counted: world.numbers.counted[lang] };
  return fillNumbers(text, values, words, name =>
    world.roles[name] ? characterFor(name, lesson, world).name[lang] : undefined,
  );
}

/** The line behind an id: the lesson's own first, then the shared ones. */
export function findLine(id: string, lesson: Lesson, world: World): { line: Line; home: string } | undefined {
  const own = lesson.lines?.[id];
  if (own) return { line: own, home: lesson.id };
  if (world.lines[id]) return { line: world.lines[id], home: 'shared' };
}

export function describeLine(
  id: string,
  line: Line,
  home: string,
  values: NumberValues,
  lang: Lang,
  lesson: Lesson,
  world: World,
): Speech {
  const spokenLang = line.all !== undefined ? (lesson.teaches ?? lang) : lang;
  const key = clipKey(id, line, values, spokenLang);
  return {
    id,
    lang: spokenLang,
    character: characterFor(line.by || 'guide', lesson, world).id,
    home,
    key,
    name: key.replace(/\//g, '-'),
    act: line.act || line.feel || '',
    face: line.face || null,
    text: fillText(wordingIn(line, lang), values, spokenLang, lesson, world),
  };
}

/** Lines written inside a step, instead of under `lines`, are named after their place: "step3.option2.reply". */
export function inlineLines(lesson: Lesson): { id: string; line: Line }[] {
  const found: { id: string; line: Line }[] = [];

  function walk(value: unknown, path: (string | number)[]): void {
    if (Array.isArray(value)) {
      value.forEach((entry, i) => walk(entry, [...path, entry?.id || i + 1]));
      return;
    }
    if (!value || typeof value !== 'object') return;
    if (isLine(value) && !value.silent) found.push({ id: path.join('.'), line: value });
    for (const [field, inner] of Object.entries(value)) {
      if (!UNSPOKEN_FIELDS.includes(field)) walk(inner, [...path, field]);
    }
  }

  walk(lesson.steps, []);
  return found;
}

/** Every line a lesson can ask for, with every number it can carry. */
export function clipsOf(lesson: Lesson, world: World): Speech[] {
  return lesson.scene ? clipsOfDoko(lesson, world) : prepareStepsLesson(lesson, world).spoken;
}

function clipsOfDoko(lesson: Lesson, world: World): Speech[] {
  const found = new Map<string, Speech>();

  function add(speech: Speech) {
    const place = `${speech.character}/${speech.home}/${speech.name}`;
    if (speech.text && !found.has(place)) found.set(place, speech);
  }
  function put(id: string, values: NumberValues = {}) {
    const source = findLine(id, lesson, world);
    if (!source) throw new Error(`no line called "${id}"`);
    for (const lang of LANGS) add(describeLine(id, source.line, source.home, values, lang, lesson, world));
  }

  for (const [id, line] of Object.entries(lesson.lines ?? {})) if (!numbersNeeded(line, {}).length) put(id);
  lesson.intro?.forEach(id => put(id));
  for (const step of lesson.steps) {
    for (const id of namedLines(step)) for (const values of numbersIn(step)) put(id, values);
  }
  putLinesOfThePlay(lesson, put);
  for (const { id, line } of inlineLines(lesson)) {
    for (const lang of LANGS) add(describeLine(id, line, lesson.id, {}, lang, lesson, world));
  }
  return [...found.values()];
}

/** The ids of the named lines that a step asks for. */
function namedLines(step: StepSource): string[] {
  const refs = [
    ...(step.say ?? []),
    step.ask,
    ...(step.draws ?? []).map(draw => draw.ask),
    step.reply,
    step.more,
    step.fewer,
    ...(step.options ?? step.replies ?? []).map(option => option.reply),
  ];
  const ids = refs.filter(ref => typeof ref === 'string');
  // In a `make` step these two carry the number the child chose. See putLinesOfThePlay.
  return step.type === 'make' ? ids.filter(id => id !== step.more && id !== step.fewer) : ids;
}

/** Every set of numbers that a step can put into a line. */
function numbersIn(step: StepSource): Required<Pick<NumberValues, 'a' | 'b' | 'n'>>[] {
  return (step.draws ?? [step]).map(({ groups = [] }) => {
    const [a, b = 0] = groups;
    return { a, b, n: (a || 0) + b, t: step.target };
  });
}

/** What the doko play says by itself, whatever the lesson asks for. */
function putLinesOfThePlay(lesson: Lesson, put: (id: string, values?: NumberValues) => void) {
  const top = Math.max(0, ...(lesson.cards ?? [DEFAULT_TOP_CARD]));
  for (let n = 1; n <= top; n++) put('n', { n });
  for (const id of ['lift', 'miss', 'miss2', 'miss3', 'ask']) put(id);

  for (const step of lesson.steps) {
    if (step.type === 'make') putLinesOfMaking(step, top, put);
    if (step.type !== 'count' && step.type !== 'join') continue;
    for (const values of numbersIn(step)) {
      put(values.b ? 'right' : 'rightone', values);
      if (step.play !== 'watch' && values.b) {
        put('these', { a: values.a });
        put('these', { a: values.b });
      }
    }
  }
}

function putLinesOfMaking(step: StepSource, top: number, put: (id: string, values?: NumberValues) => void) {
  const target = step.target!;
  const [first, second] = step.groups!;
  for (let n = 1; n <= top; n++) {
    const id = n < target ? step.more || 'more' : step.fewer || 'fewer';
    if (n !== target && typeof id === 'string') put(id, { n, t: target });
  }
  for (let a = 1; a <= first; a++) {
    const b = target - a;
    if (b > 0 && b <= second) put('right', { a, b, n: target });
  }
}
