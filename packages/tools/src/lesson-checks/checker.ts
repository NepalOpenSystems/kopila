// The parts of a lesson that every step can have: words, lines, pictures, cards and ids. A lesson file may hold anything,
// so nothing here trusts its types.
import { isLine, type CardSource, type Lesson, type StepSource, type World } from '@kopila/core';
import { isSet, Report } from './report.ts';

const FACES = ['warm', 'glad', 'curious', 'hush', 'shy', 'urgent'];
const LINE_FIELDS = ['by', 'face', 'act', 'en', 'ne', 'all', 'silent', 'hidden'];
const NEPALI = /[\u0900-\u097F]/;
/** {a}, {b}, {n} and {t} are numbers, {ac} counts people, and {A} begins a sentence. */
const NUMBER_SLOT = /^([abnt]c?|[ABNT])$/;

type Loose = Record<string, any>;

export class LessonChecker {
  readonly lesson: Lesson;
  readonly world: World;
  readonly report = new Report();
  private readonly names: string[];

  constructor(lesson: Lesson, world: World) {
    this.lesson = lesson;
    this.world = world;
    this.names = Object.values(world.cast).flatMap(({ name, alsoWords = [] }) =>
      [name.en, name.ne].filter(word => !alsoWords.includes(word)),
    );
  }

  onlyFields(entry: object, allowed: string[], place: string): void {
    for (const field of Object.keys(entry)) {
      if (!allowed.includes(field)) this.report.error(place, `unknown field "${field}"`);
    }
  }

  role(role: string, place: string): void {
    if (!this.world.roles[role]) this.report.error(place, `no role "${role}"`);
  }

  // ---- words

  words(value: unknown, place: string, { allowsNumbers = false } = {}): void {
    const { report, lesson } = this;
    if (!isLine(value)) {
      report.error(place, 'needs { "en": ..., "ne": ... }, or { "all": ... } for words taught in one language');
      return;
    }
    const { en, ne, all, by, face } = value;
    if (isSet(all)) {
      if (!lesson.teaches) report.error(place, '"all" needs "teaches": "ne" or "en" at the top of the lesson');
      if (isSet(en) || isSet(ne)) report.error(place, 'use "all" or "en" and "ne", not both');
    } else {
      if (!en?.trim()) report.error(place, '"en" is missing');
      if (!ne?.trim()) report.error(place, '"ne" is missing');
    }
    if (en && NEPALI.test(en) && lesson.teaches !== 'ne') report.warn(place, 'Nepali letters in the English text');
    if (ne && !NEPALI.test(ne) && /[a-z]{3}/i.test(ne) && lesson.teaches !== 'en') {
      report.warn(place, 'no Nepali letters in the Nepali text');
    }
    if (typeof by === 'string' && !this.world.roles[by]) {
      report.error(place, `no role "${by}". Roles: ${Object.keys(this.world.roles).join(', ')}`);
    }
    if (face !== undefined && face !== null && !FACES.includes(face))
      report.error(place, `face must be one of ${FACES.join(', ')}`);
    for (const text of [en, ne, all]) if (text) this.slotsAndNames(text, place, allowsNumbers);
  }

  private slotsAndNames(text: string, place: string, allowsNumbers: boolean): void {
    for (const [, slot] of text.matchAll(/\{(\w+)\}/g)) {
      const isNumber = allowsNumbers && NUMBER_SLOT.test(slot);
      if (!this.world.roles[slot] && !isNumber) this.report.error(place, `{${slot}} means nothing here`);
    }
    for (const name of this.names) {
      // Nepali endings join the name (टुसालाई), so only a name in Latin letters must also end there.
      const end = NEPALI.test(name) ? '' : '(?![\\p{L}\\p{M}])';
      if (!new RegExp(`(^|[^\\p{L}\\p{M}])${name}${end}`, 'u').test(text)) continue;
      this.report.error(place, `write the role, such as {guide}, instead of the name "${name}"`);
    }
  }

  /** A line's id, or a line written in place. */
  line(value: unknown, place: string, step: Loose = {}): void {
    if (typeof value !== 'string') return this.words(value, place);
    const line = this.lesson.lines?.[value] ?? this.world.lines[value];
    if (!line) return this.report.error(place, `no line called "${value}"`);
    const hasNumbers = /\{[abntABNT]c?\}/.test(`${line.en}${line.ne}`);
    if (hasNumbers && !isSet(step.groups) && !isSet(step.draws)) {
      this.report.error(place, `line "${value}" has number slots, so it needs a step with groups`);
    }
  }

  ownLines(): void {
    for (const [id, line] of Object.entries(this.lesson.lines ?? {})) {
      const place = `line ${id}`;
      if (!/^[a-z0-9-]+$/.test(id)) this.report.error(place, 'ids use small letters, digits and hyphens');
      this.onlyFields(line, LINE_FIELDS, place);
      this.words(line, place, { allowsNumbers: true });
      if (!line.act) this.report.warn(place, 'no "act" note, so the voice has no direction');
    }
  }

  // ---- pictures and cards

  picture(id: unknown, place: string): void {
    if (typeof id !== 'string') return this.report.error(place, 'thing must be an id');
    if (this.world.things[id]) return;
    const own = this.lesson.things?.[id];
    if (own) return void this.report.wanted.push(`picture "${id}": ${own.describe || ''}`);
    const advice = 'Add it under "things" with en, ne and describe, and it will be drawn later';
    this.report.error(place, `no picture "${id}". ${advice}`);
  }

  card(card: CardSource | undefined, place: string): void {
    const { report } = this;
    if (!card || typeof card !== 'object') return report.error(place, 'needs text, thing or math');
    const { text, thing, math, who, count } = card;
    if (![text, thing, math, who].some(isSet)) report.error(place, 'needs text, thing, who or math');
    if (isSet(who)) this.role(who!, place);
    if (isSet(count)) {
      const isCount = Number.isInteger(count) && count! > 0;
      if (!isCount || !(isSet(thing) || isSet(who))) {
        report.error(place, 'count is a whole number above 0, beside a thing');
      }
    }
    if (isSet(text)) this.words(text, `${place} text`);
    if (isSet(thing)) this.picture(thing, place);
    if (isSet(math) && typeof math !== 'string') report.error(place, 'math must be a LaTeX string');
  }

  // ---- lists

  list<Field extends keyof StepSource>(step: StepSource, field: Field, place: string, least: number) {
    return this.entries(step[field], field, place, least) as Extract<NonNullable<StepSource[Field]>, unknown[]>;
  }

  entries(value: unknown, name: string, place: string, least: number): unknown[] {
    if (Array.isArray(value) && value.length >= least) return value;
    this.report.error(place, `${name} needs at least ${least}`);
    return [];
  }

  /** Every entry needs an id of its own. Returns the ids. */
  ids(entries: { id?: string }[], place: string): Set<string | undefined> {
    const seen = new Set<string | undefined>();
    entries.forEach((entry, i) => {
      const id = entry?.id;
      if (!/^[a-z0-9][a-z0-9-]*$/.test(id || '')) {
        this.report.error(`${place} ${i + 1}`, 'needs an id in small letters, digits and hyphens');
      } else if (seen.has(id)) this.report.error(place, `id "${id}" is used twice`);
      seen.add(id);
    });
    return seen;
  }
}
