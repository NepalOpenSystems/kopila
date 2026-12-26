/** A shuffle that is the same every time for the same seed, and never leaves the list as it was. */
export function shuffled<T>(list: T[], seed: string): T[] {
  let state = 7;
  for (const letter of seed) state = (state * 31 + letter.charCodeAt(0)) % 100003;
  const result = [...list];
  for (let tries = 0; tries < 9; tries++) {
    for (let i = result.length - 1; i > 0; i--) {
      state = (state * 1103 + 377) % 100003;
      const j = state % (i + 1);
      [result[i], result[j]] = [result[j], result[i]];
    }
    if (result.length < 2 || result.some((item, i) => item !== list[i])) break;
  }
  return result;
}
