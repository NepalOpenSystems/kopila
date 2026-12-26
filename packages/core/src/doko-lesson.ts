// Turns a lesson that uses the doko scene, plus the shared content, into what the doko player plays.
import type { BootExtras, DokoBoot, DokoLesson, DokoMode, DokoRound, LessonGrownUpTexts } from './boot.ts';
import type { Lesson, StepSource } from './lesson.ts';
import { characterFor, clipsOf, type Speech } from './speech.ts';
import { wordingIn, type Lang, type Line, type LineRef } from './text.ts';
import type { World } from './world.ts';

const JOIN_MODES = { watch: 'watch', send: 'join', apart: 'apart' } as const;

function modeOf(step: StepSource): DokoMode {
  if (step.type === 'count') return 'ready';
  if (step.type === 'join') return JOIN_MODES[step.play!];
  return step.type as DokoMode;
}

export function prepareDokoLesson(lesson: Lesson, world: World): DokoLesson {
  const lines: DokoLesson['lines'] = {};
  const things: DokoLesson['things'] = {};

  const fillNames = (text: string, lang: Lang) =>
    text.replace(/\{(\w+)\}/g, (whole, name: string) =>
      world.roles[name] ? characterFor(name, lesson, world).name[lang] : whole,
    );

  function addLine(id: string, line: Line) {
    const textIn = (lang: Lang) =>
      fillNames(wordingIn(line, lang), line.all !== undefined ? (lesson.teaches ?? lang) : lang);
    lines[id] = { face: line.face || null, en: textIn('en'), ne: textIn('ne'), hidden: Boolean(line.hidden) };
  }

  /** A line written inside a step gets the same id here as in speech.ts. */
  function nameLine(ref: LineRef, path: string): string;
  function nameLine(ref: LineRef | undefined, path: string): string | undefined;
  function nameLine(ref: LineRef | undefined, path: string) {
    if (typeof ref === 'string' || !ref) return ref;
    addLine(path, ref);
    return path;
  }

  function prepareRound(step: StepSource): DokoRound {
    const { ask, more, fewer, draws, say = [], ...rest } = step;
    for (const { thing } of draws ?? [step]) if (thing) things[thing] = world.things[thing];
    return {
      ...rest,
      ...(ask && { ask: nameLine(ask, `${step.id}.ask`) }),
      ...(more && { more: nameLine(more, `${step.id}.more`) }),
      ...(fewer && { fewer: nameLine(fewer, `${step.id}.fewer`) }),
      ...(draws && {
        draws: draws.map(({ ask: drawAsk, ...draw }, i) => ({
          ...draw,
          ...(drawAsk && { ask: nameLine(drawAsk, `${step.id}.draws.${i + 1}.ask`) }),
        })),
      }),
      mode: modeOf(step),
      scored: Boolean(step.check),
      say: say.map((ref, i) => nameLine(ref, `${step.id}.say.${i + 1}`)),
    };
  }

  function grownUpTexts(lang: Lang): LessonGrownUpTexts {
    const shared = world.ui.grownups[lang];
    const filled = Object.fromEntries(
      Object.entries(shared).map(([key, value]) => [key, typeof value === 'string' ? fillNames(value, lang) : value]),
    ) as typeof shared;
    const [first, ...others] = shared.honest;
    return {
      ...filled,
      idea: lesson.grownups.idea[lang],
      tryIt: lesson.grownups.tryIt[lang],
      honest: [first, ...(lesson.grownups.honest ?? []).map(text => text[lang]), ...others],
    };
  }

  for (const [id, line] of Object.entries({ ...world.lines, ...lesson.lines })) addLine(id, line);
  const rounds = lesson.steps.map(prepareRound);
  return {
    id: lesson.id,
    title: lesson.title,
    cards: lesson.cards!,
    intro: lesson.intro!,
    replayFrom: lesson.replayFrom || rounds[0].id,
    digits: world.numbers.digits,
    words: world.numbers.words,
    counted: world.numbers.counted,
    lines,
    rounds,
    things,
    end: { thing: lesson.steps[lesson.steps.length - 1].thing! },
    ui: { en: world.ui.buttons.en, ne: world.ui.buttons.ne },
    grown: { en: grownUpTexts('en'), ne: grownUpTexts('ne') },
  };
}

/** `clipFor` gives the address of a recorded clip, "wait" if it is coming, or nothing. */
export function bootDoko(
  lesson: Lesson,
  world: World,
  clipFor: (speech: Speech) => string | undefined,
  extras?: BootExtras,
): DokoBoot {
  const actor = (role: string) => {
    const { id, art } = characterFor(role, lesson, world);
    if (!art) throw new Error(`the ${role} needs a drawing before the doko play can use them`);
    return { id, art };
  };
  const clips: Record<string, string> = {};
  for (const speech of clipsOf(lesson, world)) {
    const address = clipFor(speech);
    if (address) clips[speech.key] = address;
  }
  return {
    lesson: prepareDokoLesson(lesson, world),
    settings: world.settings,
    guide: actor('guide'),
    parent: actor('parent'),
    clips,
    voiceIsAI: Object.keys(clips).length > 0,
    ...extras,
  };
}
