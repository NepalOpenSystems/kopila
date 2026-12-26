// Compares what was said with the script.

/** Only the letters and digits, so that punctuation and capitals do not matter. */
const plainWords = (text: string) =>
  text
    .normalize('NFC')
    .toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ')
    .trim();

export const hasSameWords = (a: string, b: string) => plainWords(a) === plainWords(b);

/** How far what a listener heard is from the script: 0 is every letter, 1 is nothing. Only good for comparing takes. */
export function mishearing(script: string, heard: string): number {
  const letters = (text: string) => plainWords(text).replace(/[ ँं]/g, '');
  const a = letters(script);
  return Math.min(1, editDistance(a, letters(heard)) / a.length);
}

/** How many letters must change to turn one text into the other. */
function editDistance(a: string, b: string): number {
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) {
      const change = row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1);
      next[j] = Math.min(row[j] + 1, next[j - 1] + 1, change);
    }
    row = next;
  }
  return row[b.length];
}
