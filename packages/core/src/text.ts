// Text in the two languages, and the lines that characters speak.

export const LANGS = ['en', 'ne'] as const;
export type Lang = (typeof LANGS)[number];

/** Text in both languages. */
export type Both = Record<Lang, string>;

/** Text in both languages, or `all`: words being taught, which stay the same whatever language the child chose. */
export type Wording = Partial<Both> & { all?: string };

/** Something said aloud. */
export type Line = Wording & {
  /** The role that says it: "guide" if left out. */
  by?: string;
  /** One of the player's faces. Null leaves the face as it is. */
  face?: string | null;
  /** A private note on how to say it. */
  act?: string;
  /** An earlier name for `act`. */
  feel?: string;
  /** Shown, never spoken. */
  silent?: boolean;
  /** Spoken, and shown only when the child asks to hear it again. */
  hidden?: boolean;
};

/** A line written in place, or the id of a named line. */
export type LineRef = string | Line;

/** The numbers a line may contain: {a} and {b} are the two groups, {n} the total, {t} the target. */
export type NumberSlot = 'a' | 'b' | 'n' | 't';
export type NumberValues = Partial<Record<NumberSlot, number>>;

export const otherLang = (lang: Lang): Lang => (lang === 'en' ? 'ne' : 'en');

export function isLine(value: unknown): value is Line {
  if (!value || typeof value !== 'object') return false;
  const { en, ne, all } = value as Wording;
  return typeof en === 'string' || typeof ne === 'string' || typeof all === 'string';
}

/** The wording in one language. */
export function wordingIn(text: Wording, lang: Lang): string {
  return (text.all ?? text[lang]) as string;
}

/** A number written in the digits of a language. */
export function writeNumber(n: number, digits: string): string {
  return String(n).replace(/\d/g, d => digits.charAt(Number(d)));
}

/** Fills {a}, {A}, {ac} and so on with number words. Other names in braces are left to `other`. */
export function fillNumbers(
  text: string,
  values: NumberValues,
  words: { plain: string[]; counted: string[] },
  other: (name: string, whole: string) => string | undefined = () => undefined,
): string {
  return text.replace(/\{(\w+)\}/g, (whole, name: string) => {
    const replacement = other(name, whole);
    if (replacement !== undefined) return replacement;

    const isCounted = /^[abnt]c$/.test(name);
    const lower = name.toLowerCase();
    const value = values[(isCounted ? name[0] : lower) as NumberSlot];
    if (value === undefined) return '';

    const word = (isCounted ? words.counted : words.plain)[value];
    const startsSentence = !isCounted && name !== lower;
    return startsSentence ? word.charAt(0).toUpperCase() + word.slice(1) : word;
  });
}

/** Which numbers a line needs, read from its own words. A line with both groups does not need the total as well. */
export function numbersNeeded(line: Wording, values: NumberValues): (number | undefined)[] {
  const text = `${line.en ?? ''}${line.ne ?? ''}${line.all ?? ''}`;
  const needed: (number | undefined)[] = [];
  for (const slot of ['a', 'b', 'n', 't'] as const) {
    const isUsed = new RegExp(`\\{(${slot}c?|${slot.toUpperCase()})\\}`).test(text);
    const isTotalOfBoth = slot === 'n' && needed.length === 2;
    if (isUsed && !isTotalOfBoth) needed.push(values[slot]);
  }
  return needed;
}

/** How the player asks for a clip: "ne/right/2-3". Its file has hyphens instead: "ne-right-2-3.mp3". */
export function clipKey(id: string, line: Wording, values: NumberValues, lang: Lang): string {
  const numbers = numbersNeeded(line, values);
  return `${lang}/${id}${numbers.length ? `/${numbers.join('-')}` : ''}`;
}
