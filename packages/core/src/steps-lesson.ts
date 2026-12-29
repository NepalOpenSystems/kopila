// Turns a lesson without a scene into what the steps player plays. Every sentence is worked out here, in both
// languages, so the player has no rules about words. It also knows every line such a lesson can say, for recording.
import type {
  BootExtras,
  LessonGrownUpTexts,
  PreparedCard,
  PreparedLine,
  PreparedPerson,
  PreparedPicture,
  PreparedStep,
  StepsBoot,
  StepsLesson,
} from './boot.ts';
import type { CardSource, Lesson, StepSource } from './lesson.ts';
import { characterFor, describeLine, fillText, findLine, type Speech } from './speech.ts';
import {
  isLine,
  LANGS,
  wordingIn,
  type Both,
  type Lang,
  type Line,
  type LineRef,
  type NumberValues,
  type Wording,
} from './text.ts';
import type { World } from './world.ts';

type Path = (string | number)[];

type Prepared = {
  lesson: StepsLesson;
  pics: Record<string, PreparedPicture>;
  people: Record<string, PreparedPerson>;
  spoken: Speech[];
};

/** The number a text shows, in either script, or null when it is more than a number. */
function numberIn(text: string): number | null {
  const digits = text.replace(/[०-९]/g, d => String('०१२३४५६७८९'.indexOf(d)));
  return /^\d+$/.test(digits) ? Number(digits) : null;
}

const hasOnlyText = (cards: CardSource[]) => cards.some(card => card.text && !card.thing && !card.who);
const inBoth = (make: (lang: Lang) => string): Both => ({ en: make('en'), ne: make('ne') });
const sum = (numbers: number[]) => numbers.reduce((a, b) => a + b, 0);

export function prepareStepsLesson(lesson: Lesson, world: World): Prepared {
  const pics: Prepared['pics'] = {};
  const people: Prepared['people'] = {};
  const spoken = new Map<string, Speech>();
  const isLanguageLesson = Boolean(lesson.teaches);

  // ---- people and pictures

  function addPerson(role: string): string {
    if (!people[role]) {
      const character = characterFor(role, lesson, world);
      people[role] = { id: character.id, name: character.name, drawn: Boolean(character.art) };
      if (!character.art) addPicture(character.id, character.name);
    }
    return role;
  }

  function addPicture(id: string, name?: Both): string {
    if (pics[id]) return id;
    const thing = world.things[id];
    const { pictures, tight } = world.standIns;
    const title = lesson.things?.[id] ?? thing ?? name ?? { en: id, ne: id };
    const picture: PreparedPicture = {
      en: title.en,
      ne: title.ne,
      drawn: Boolean(thing),
      svg: thing ? null : pictures[id] || null,
      tight: tight.includes(id),
      sound: thing?.sound,
    };
    if (!thing) {
      const variations: string[] = [];
      for (let i = 0; pictures[`${id}~${i}`]; i++) variations.push(pictures[`${id}~${i}`]);
      if (variations.length) picture.alts = variations;
      if (pictures[`${id}~front`]) {
        picture.back = pictures[`${id}~back`];
        picture.front = pictures[`${id}~front`];
      }
    }
    pics[id] = picture;
    return id;
  }

  // ---- lines

  /** A line, ready to show and to say in each language. */
  function prepareLine(ref: LineRef | null | undefined, path: Path, values: NumberValues = {}): PreparedLine | null {
    if (!ref) return null;
    let id = path.join('.');
    let home = lesson.id;
    let line: Line;
    if (typeof ref === 'string') {
      const found = findLine(ref, lesson, world);
      if (!found) throw new Error(`no line called "${ref}"`);
      id = ref;
      ({ line, home } = found);
    } else {
      line = ref;
    }
    if (!isLine(line)) return null;

    const inLang = (lang: Lang) => {
      const speech = describeLine(id, line, home, values, lang, lesson, world);
      if (!line.silent && speech.text) spoken.set(`${speech.character}/${speech.home}/${speech.name}`, speech);
      return { text: speech.text, lang: speech.lang, key: speech.key };
    };
    return {
      by: addPerson(line.by || 'guide'),
      face: line.face || null,
      hidden: Boolean(line.hidden),
      silent: Boolean(line.silent),
      en: inLang('en'),
      ne: inLang('ne'),
    };
  }

  const sharedLine = (id: string, values?: NumberValues) => prepareLine(id, [id], values);

  /** The name of a picture, said when it is touched. In a language lesson it is the name in that language. */
  function nameOf(id: string): PreparedLine | null {
    const { en, ne } = pics[id];
    return prepareLine(lesson.teaches ? { all: pics[id][lesson.teaches] } : { en, ne }, ['name', id]);
  }

  const plainText = (text: Wording) => inBoth(lang => fillText(wordingIn(text, lang), {}, lang, lesson, world));

  // ---- cards

  /** A card, or something to look at. `saysName` decides if touching a picture without words says its name. */
  function prepareCard(source: CardSource, path: Path, saysName: boolean): PreparedCard {
    const card: PreparedCard = { id: source.id, count: source.count || 1 };
    if (source.who) card.who = addPerson(source.who);
    if (source.thing) card.thing = addPicture(source.thing);
    if (source.text) card.text = prepareLine(source.text, [...path, 'text'])!;
    if (source.math) card.text = { en: { text: source.math }, ne: { text: source.math }, silent: true } as PreparedLine;
    if (source.label) card.label = plainText(source.label);
    if (saysName && card.thing) card.name = nameOf(card.thing);
    if (source.right) card.right = true;
    if (source.reply) card.reply = prepareLine(source.reply, [...path, 'reply']);
    if (source.bin) card.bin = source.bin;
    return card;
  }

  const prepareCards = (step: StepSource, field: 'options' | 'bins' | 'items', saysName: boolean) =>
    step[field]!.map((source, i) => prepareCard(source, [step.id, field, source.id || i + 1], saysName));

  /** One line of a worked example. */
  function prepareExampleLine(source: CardSource, path: Path, values: NumberValues): PreparedCard {
    const card = prepareCard(source, path, !source.say);
    if (card.text) card.number = { en: numberIn(card.text.en.text), ne: numberIn(card.text.ne.text) };
    card.say = prepareLine(source.say, [...path, 'say'], values);
    return card;
  }

  // ---- steps

  function countingLines(to: number): Record<number, PreparedLine | null> {
    const lines: Record<number, PreparedLine | null> = {};
    for (let n = 1; n <= to; n++) lines[n] = sharedLine('n', { n });
    return lines;
  }

  function prepareStep(step: StepSource): PreparedStep {
    const { id, type } = step;
    const groups = step.groups ?? [];
    const total = sum(groups);
    const values: NumberValues = { a: groups[0], b: groups[1] || 0, n: total, t: step.target };
    const show = step.show ?? [];

    const prepared: PreparedStep = {
      id,
      type,
      help: step.help,
      check: Boolean(step.check),
      tieBreak: Boolean(step.tieBreak),
      say: (step.say ?? []).map((ref, i) => prepareLine(ref, [id, 'say', i + 1], values)).filter(line => line !== null),
      ask: prepareLine(step.ask, [id, 'ask'], values),
      hint: prepareLine(step.hint, [id, 'hint'], values),
      reply: prepareLine(step.reply, [id, 'reply'], values),
      finding: prepareLine(step.finding, [id, 'finding'], values),
      show: show.map((source, i) => prepareCard(source, [id, 'show', i + 1], true)),
    };

    // Saying a picture's name could give the answer away. So an answer card says it only when the child is
    // listening for its sound: in a language lesson, with letters on the other side of the question.
    const saysNameBeside = (question: CardSource[]) => isLanguageLesson && hasOnlyText(question);

    switch (type) {
      case 'choose':
        prepared.options = prepareCards(step, 'options', saysNameBeside(show));
        prepared.shuffle = Boolean(step.shuffle);
        break;
      case 'example':
        prepared.lines = step.lines!.map((source, i) => prepareExampleLine(source, [id, 'lines', i + 1], values));
        break;
      case 'sort':
        prepared.bins = prepareCards(step, 'bins', false);
        prepared.items = prepareCards(step, 'items', saysNameBeside(step.bins!));
        break;
      case 'order':
        prepared.items = prepareCards(step, 'items', false);
        break;
      case 'match':
        prepared.pairs = step.pairs!.map(pair => ({
          id: pair.id,
          a: prepareCard(pair.a, [id, 'pairs', pair.id, 'a'], saysNameBeside([pair.b])),
          b: prepareCard(pair.b, [id, 'pairs', pair.id, 'b'], saysNameBeside([pair.a])),
        }));
        break;
      case 'trace':
        prepared.glyph = inBoth(lang => wordingIn(step.glyph!, lang));
        break;
      case 'explore':
        prepared.model = step.model;
        prepared.settings = { ...step.settings! };
        addPicture(prepared.settings.thing);
        addPicture(prepared.settings.container);
        break;
      case 'do':
        prepared.materials = (step.materials ?? []).map(text => inBoth(lang => wordingIn(text, lang)));
        break;
    }

    if (step.thing) {
      prepared.thing = addPicture(step.thing);
      prepared.groups = groups;
      if (type !== 'end') prepared.name = nameOf(step.thing);
    }

    switch (type) {
      case 'count':
        prepared.n = countingLines(total);
        prepared.done = sharedLine(groups.length === 2 ? 'right' : 'rightone', values);
        break;
      case 'join':
        prepared.n = countingLines(total);
        prepared.done = sharedLine('right', values);
        break;
      case 'takeaway':
        prepareTakingAway(prepared, step, total);
        break;
      case 'make':
        prepareMaking(prepared, step, total);
        break;
    }
    return prepared;
  }

  function prepareTakingAway(prepared: PreparedStep, step: StepSource, total: number) {
    const take = step.take!;
    const left = total - take;
    prepared.take = take;
    prepared.left = left;
    prepared.n = countingLines(step.ask ? Math.max(take, left) : take);
    if (step.ask) {
      prepared.done = sharedLine('rightone', { n: left });
      prepared.missed = ['miss', 'miss2', 'miss3'].map(id => sharedLine(id));
    }
  }

  function prepareMaking(prepared: PreparedStep, step: StepSource, total: number) {
    const target = step.target!;
    prepared.target = target;
    prepared.n = countingLines(total);
    prepared.wrong = {};
    for (let n = 1; n <= total; n++) {
      if (n === target) continue;
      const [ref, field] = n < target ? [step.more || 'more', 'more'] : [step.fewer || 'fewer', 'fewer'];
      prepared.wrong[n] = prepareLine(ref, [step.id, field], { n, t: target });
    }
    // "Yes, 3!" would confuse beside a card that says 30 or 13.
    const showsAnotherNumber = (step.show ?? []).some(card => {
      const shown = card.text && numberIn(wordingIn(card.text, 'en'));
      return shown !== null && shown !== undefined && shown !== target;
    });
    if (!showsAnotherNumber) prepared.done = sharedLine('rightone', { n: target });
  }

  // ---- the grown-up page

  function grownUpTexts(lang: Lang): LessonGrownUpTexts {
    const shared = world.ui.grownups[lang];
    const fill = (text: string | undefined) => (text ? fillText(text, {}, lang, lesson, world) : '');
    const [first, ...others] = shared.honest;
    const hasStandIns = Object.values(pics).some(picture => !picture.drawn);
    return {
      ...shared,
      ai: fill(shared.ai),
      idea: fill(lesson.grownups?.idea?.[lang]),
      tryIt: fill(lesson.grownups?.tryIt?.[lang]),
      honest: [
        first,
        ...(lesson.grownups?.honest ?? []).map(text => text[lang]),
        ...others,
        ...(hasStandIns ? [shared.pictures] : []),
      ],
    };
  }

  const steps = lesson.steps.map(prepareStep);
  const grown = { en: grownUpTexts('en'), ne: grownUpTexts('ne') };
  addPerson('guide');
  return {
    lesson: {
      id: lesson.id,
      title: lesson.title,
      teaches: lesson.teaches || null,
      steps,
      digits: world.numbers.digits,
      ui: { en: world.ui.buttons.en, ne: world.ui.buttons.ne },
      grown,
    },
    pics,
    people,
    spoken: [...spoken.values()],
  };
}

/** `clipFor` gives the address of a recorded clip, "wait" if it is coming, or nothing. A lesson is heard in one voice
    from start to end: until every line is recorded in a language, that language uses the device's voice. */
export function bootSteps(
  lesson: Lesson,
  world: World,
  clipFor: (speech: Speech) => string | undefined,
  extras?: BootExtras & { videoSrc?: string },
): StepsBoot {
  const { spoken, ...prepared } = prepareStepsLesson(lesson, world);
  const { videoSrc, ...options } = extras ?? {};
  if (videoSrc && lesson.video) prepared.lesson.video = { ...lesson.video, src: videoSrc };
  const found: Record<string, string> = {};
  const incomplete = new Set<string>();
  for (const speech of spoken) {
    const address = clipFor(speech);
    if (address) found[speech.key] = address;
    else incomplete.add(speech.lang);
  }
  const clips = Object.fromEntries(
    Object.entries(found).filter(([key]) => !LANGS.some(lang => incomplete.has(lang) && key.startsWith(`${lang}/`))),
  );
  return {
    ...prepared,
    settings: world.settings,
    guideSize: characterFor('guide', lesson, world).art?.size ?? [1, 1],
    clips,
    voiceIsAI: Object.keys(clips).length > 0,
    ...options,
  };
}
