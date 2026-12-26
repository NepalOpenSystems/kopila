/** Splits a text into its sentences, in either script. */
export function sentences(text: string): string[] {
  return (text.match(/[^.!?।]+[.!?।]+["”’)]*/g) ?? [text]).map(sentence => sentence.trim());
}
