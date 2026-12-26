// Turns text typed in the Preeti font, which older Nepali documents use, into Unicode.
import glyphs from './data/preeti.json' with { type: 'json' };

const LETTERS: Record<string, string> = glyphs;
/** Letters that Preeti builds from two keys. */
const PAIRS: [string, string][] = [
  ['k|m', 'फ्र'],
  ['j|m', 'क्र'],
  ['km', 'फ'],
  ['em', 'झ'],
  ['pm', 'ऊ'],
];
const HALF_F = { ˆ: 'फ्' };
/** Two signs are typed in another place than where Unicode wants them, so they wait as marks. */
const REPH = '\u0001';
const SHORT_I = '\u0002';
/** Where pairs wait while the single letters are replaced. */
const FIRST_PAIR = 0xe000;

const CLUSTER = '(?:[क-ह]्)*[क-ह]';
const JOINED: [string, string][] = [
  ['अाे', 'ओ'],
  ['अाै', 'औ'],
  ['अा', 'आ'],
  ['एे', 'ऐ'],
  ['ाे', 'ो'],
  ['ाै', 'ौ'],
];

/** An unknown letter is an error, because a wrong title is worse than none. */
export function fromPreeti(typed: string): string {
  const letters: Record<string, string> = { ...LETTERS, ...HALF_F };
  let text = typed;
  PAIRS.forEach(([keys, letter], i) => {
    const mark = String.fromCharCode(FIRST_PAIR + i);
    letters[mark] = letter;
    text = text.replaceAll(keys, mark);
  });
  text = Array.from(text, key => {
    if (letters[key] === undefined) throw new Error(`"${key}" is not a Preeti letter, in "${typed}"`);
    return letters[key];
  }).join('');

  text = text
    .replaceAll('्ा', '')
    .replace(new RegExp(`${SHORT_I}(${CLUSTER})`, 'g'), '$1ि')
    .replace(new RegExp(`(${CLUSTER}[ािीुूृेैोौंँ]*)${REPH}`, 'g'), 'र्$1')
    .replaceAll(`इ${REPH}`, 'ई');
  for (const [parts, whole] of JOINED) text = text.replaceAll(parts, whole);
  return text
    .replace(/([ंँ])([ािीुूेैोौ])/g, '$2$1')
    .replace(/ +/g, ' ')
    .trim();
}
